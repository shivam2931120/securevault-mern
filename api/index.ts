import type { Request, Response } from "express";
import { createApp } from "../server/src/app.js";
import { readConfig } from "../server/src/config/env.js";
import { connectDatabase } from "../server/src/lib/database.js";
// Build Express and its limiters once when a function instance is initialized.
// A bad configuration still leaves liveness available and other routes return 503.
export function createHandler() {
  let config: ReturnType<typeof readConfig> | undefined;
  let app: ReturnType<typeof createApp> | undefined;
  try {
    config = readConfig({ ...process.env, NODE_ENV: "production" });
    app = createApp(config, undefined, {
      serveClient: false,
      sharedLimits: true,
    });
  } catch {
    // Never log environment values or configuration validation details.
  }
  return async function handler(req: Request, res: Response) {
    res.setHeader("Cache-Control", "no-store");
    const path = (req.url ?? "").split("?")[0];
    if (req.method === "GET" && path === "/api/health") {
      res.status(200).json({ data: { status: "ok" } });
      return;
    }
    try {
      if (!config || !app) throw new Error("Invalid deployment configuration");
      await connectDatabase(config.MONGODB_URI);
    } catch {
      res.status(503).json({
        error: {
          code: "DATABASE_UNAVAILABLE",
          message:
            "Vault service is unavailable. Check the deployment database configuration.",
        },
      });
      return;
    }
    return app(req, res);
  };
}
export default createHandler();
