import type { Request, Response } from "express";
import { createApp } from "../server/src/app.js";
import { readConfig } from "../server/src/config/env.js";
import { connectDatabase } from "../server/src/lib/database.js";
let app: ReturnType<typeof createApp> | undefined;
export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const path = (req.url ?? "").split("?")[0];
  if (req.method === "GET" && path === "/api/health") {
    res.status(200).json({ data: { status: "ok" } });
    return;
  }
  try {
    const config = readConfig({ ...process.env, NODE_ENV: "production" });
    app ??= createApp(config, undefined, {
      serveClient: false,
      sharedLimits: true,
    });
    await connectDatabase(config.MONGODB_URI);
  } catch {
    res
      .status(503)
      .json({
        error: {
          code: "DATABASE_UNAVAILABLE",
          message:
            "Vault service is unavailable. Check the deployment database configuration.",
        },
      });
    return;
  }
  return app(req, res);
}
