import mongoose from "mongoose";
import { readConfig } from "./config/env.js";
import { createApp } from "./app.js";
import { User, Session, VaultItem } from "./modules/models.js";
const config = readConfig();
try {
  await mongoose.connect(config.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([User.init(), Session.init(), VaultItem.init()]);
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
