import mongoose from "mongoose";
import {
  User,
  Session,
  VaultItem,
  RateLimitBucket,
} from "../modules/models.js";
let connection: Promise<void> | null = null;
export async function connectDatabase(uri: string) {
  if (connection) {
    await connection;
    return;
  }
  if (mongoose.connection.readyState === 1) return;
  // Share the in-flight connection and its small pool across concurrent warm invocations.
  connection ??= mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
    })
    .then(async () => {
      await Promise.all([
        User.init(),
        Session.init(),
        VaultItem.init(),
        RateLimitBucket.init(),
      ]);
    })
    .finally(() => {
      connection = null;
    });
  await connection;
}
