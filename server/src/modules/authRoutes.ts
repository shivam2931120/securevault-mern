import { MongoRateLimitStore } from "../middleware/mongoRateLimitStore.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import argon2 from "argon2";
import { z } from "zod";
import {
  paramsSchema,
  registerSchema,
  loginSchema,
} from "../../../packages/shared/src/index.js";
import type { Config } from "../config/env.js";
import { User, Session } from "./models.js";
import {
  authenticate,
  cookieName,
  cookieOptions,
  dummyHash,
  hashSecret,
  hashToken,
  issueSession,
  publicIdentity,
} from "./auth.js";
import { HttpError } from "../lib/errors.js";
export function authRouter(
  config: Config,
  limits: { registration: number; auth: number; windowMs: number },
  sharedLimits = false,
) {
  const router = Router();
  const limiter = (limit: number, windowMs: number, prefix: string) =>
    rateLimit({
      windowMs,
      limit,
      ...(sharedLimits ? { store: new MongoRateLimitStore(prefix) } : {}),
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: {
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Try again later.",
        },
      },
    });
  const authLimit = limiter(limits.auth, limits.windowMs, "auth");
  router.post("/params", authLimit, async (req, res) => {
    const { email } = paramsSchema.parse(req.body);
    const user = await User.findOne({ email });
    if (!user)
      throw new HttpError(404, "NOT_FOUND", "No account found for this email.");
    res.json({
      data: {
        authSalt: user.authSalt,
        vaultSalt: user.vaultSalt,
        protocolVersion: user.protocolVersion,
        kdfIterations: user.kdfIterations,
      },
    });
  });
  router.post(
    "/register",
    limiter(limits.registration, 60 * 60 * 1000, "register"),
    async (req, res) => {
      const { authSecret, ...data } = registerSchema.parse(req.body);
      const user = await User.create({
        ...data,
        authSecretHash: await hashSecret(authSecret),
      });
      await issueSession(req, res, user._id, config);
      res.status(201).json({ data: publicIdentity(user) });
    },
  );
  router.post("/login", authLimit, async (req, res) => {
    const { email, authSecret } = loginSchema.parse(req.body);
    const user = await User.findOne({ email }).select("+authSecretHash");
    const valid = await argon2.verify(
      user?.authSecretHash ?? (await dummyHash),
      authSecret,
    );
    if (!user || !valid)
      throw new HttpError(
        401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect.",
      );
    await issueSession(req, res, user._id, config);
    res.json({ data: publicIdentity(user) });
  });
  router.post("/logout", async (req, res) => {
    z.object({}).strict().parse(req.body);
    const token = req.cookies[cookieName(config)];
    if (typeof token === "string")
      await Session.deleteOne({ tokenHash: hashToken(token) });
    res.clearCookie(cookieName(config), cookieOptions(config));
    res.sendStatus(204);
  });
  router.get("/me", authenticate(config), (_req, res) =>
    res.json({ data: publicIdentity(res.locals.user) }),
  );

  return router;
}
