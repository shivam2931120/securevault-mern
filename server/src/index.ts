import mongoose from "mongoose";
import { readConfig } from "./config/env.js";
import { createApp } from "./app.js";
import { connectDatabase } from "./lib/database.js";
const config = readConfig();
try {
  await connectDatabase(config.MONGODB_URI);
  const server = createApp(config).listen(config.PORT, () =>
    console.info(`SecureVault listening on port ${config.PORT}`),
  );
  for (const signal of ["SIGTERM", "SIGINT"])
    process.on(signal, () => {
      server.close(() => {
        void mongoose.disconnect().then(() => process.exit(0));
      });
      setTimeout(() => process.exit(1), 10000).unref();
    });
} catch {
  console.error(
    "Startup failed. Check configuration and MongoDB availability.",
  );
  process.exit(1);
}
