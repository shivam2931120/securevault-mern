import express from "express";
import type { ErrorRequestHandler } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import mongoose from "mongoose";
import { resolve } from "node:path";
import { ZodError } from "zod";
import type { Config } from "./config/env.js";
import { authRouter } from "./modules/authRoutes.js";
import { vaultRouter } from "./modules/vaultRoutes.js";
import { HttpError } from "./lib/errors.js";
export function createApp(
  config: Config,
  limits = {
    registration: 10,
    auth: 30,
    mutations: 120,
    windowMs: 15 * 60 * 1000,
  },
  runtime = { serveClient: true, sharedLimits: false },
) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.TRUST_PROXY_HOPS);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          connectSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: config.NODE_ENV === "production" ? [] : null,
        },
      },
    }),
  );
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (_req, res) => res.json({ data: { status: "ok" } }));
  app.get("/api/ready", (_req, res) =>
    res.status(mongoose.connection.readyState === 1 ? 200 : 503).json(
      mongoose.connection.readyState === 1
        ? { data: { database: "connected" } }
        : {
            error: {
              code: "DATABASE_UNAVAILABLE",
              message: "Database unavailable. Retry shortly.",
            },
          },
    ),
  );
  app.use("/api", (req, _res, next) => {
    if (["POST", "PATCH", "DELETE"].includes(req.method)) {
      if (req.get("Origin") !== config.APP_ORIGIN)
        throw new HttpError(
          403,
          "ORIGIN_REJECTED",
          "Request origin does not match the application configuration.",
        );
      if (!req.is("application/json"))
        throw new HttpError(415, "CONTENT_TYPE", "Use application/json.");
    }
    next();
  });
  app.use(cookieParser());
  app.use(express.json({ limit: "128kb" }));
  app.use("/api", (_req, _res, next) => {
    if (mongoose.connection.readyState !== 1)
      throw new HttpError(
        503,
        "DATABASE_UNAVAILABLE",
        "Database unavailable. Retry shortly.",
      );
    next();
  });
  app.use("/api/auth", authRouter(config, limits, runtime.sharedLimits));
  app.use("/api/vault", vaultRouter(config, limits, runtime.sharedLimits));
  app.use("/api", (_req, _res) => {
    throw new HttpError(404, "NOT_FOUND", "API route not found.");
  });
  if (config.NODE_ENV === "production" && runtime.serveClient) {
    app.use(express.static(resolve("client/dist"), { index: false }));
    app.get("/{*path}", (_req, res) => {
      res.set("Cache-Control", "no-store");
      res.sendFile(resolve("client/dist/index.html"));
    });
  }
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Please check the supplied fields.",
          fields: error.flatten().fieldErrors,
        },
      });
      return;
    }
    if (error instanceof HttpError) {
      res
        .status(error.status)
        .json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error?.code === 11000) {
      res.status(409).json({
        error: {
          code: "DUPLICATE",
          message: "Email or entry ID already exists.",
        },
      });
      return;
    }
    if (error?.type === "entity.too.large") {
      res.status(413).json({
        error: { code: "BODY_TOO_LARGE", message: "Request is too large." },
      });
      return;
    }
    if (error instanceof SyntaxError && "body" in error) {
      res
        .status(400)
        .json({ error: { code: "INVALID_JSON", message: "Invalid JSON." } });
      return;
    }
    const unavailable =
      mongoose.connection.readyState !== 1 ||
      ["MongoNetworkError", "MongoServerSelectionError"].includes(error?.name);
    res.status(unavailable ? 503 : 500).json({
      error: {
        code: unavailable ? "DATABASE_UNAVAILABLE" : "INTERNAL_ERROR",
        message: unavailable
          ? "Database unavailable. Retry shortly."
          : "Unexpected error. Please try again.",
      },
    });
  };
  app.use(errors);
  return app;
}
