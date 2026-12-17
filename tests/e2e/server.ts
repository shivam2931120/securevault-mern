import mongoose from "mongoose";
import { readConfig } from "../../server/src/config/env.js";
import { connectDatabase } from "../../server/src/lib/database.js";
import { createApp } from "../../server/src/app.js";
const config = readConfig();
if (
  config.NODE_ENV !== "test" ||
  !/^securevault_[a-z0-9_]*_test$/.test(
    new URL(config.MONGODB_URI).pathname.slice(1),
  )
)
  throw new Error("E2E server requires an isolated test database");
await connectDatabase(config.MONGODB_URI);
// Many independent browser scenarios share one loopback IP. Keep real limiters
// active with a fixture-sized budget; API tests separately assert rate rejection.
const server = createApp(config, {
  registration: 50,
  auth: 100,
  mutations: 120,
  windowMs: 15 * 60 * 1000,
}).listen(config.PORT);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(() => {
      void mongoose.disconnect().then(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
