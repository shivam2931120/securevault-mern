import { createHash } from "node:crypto";
import type { Store, Options } from "express-rate-limit";
import { RateLimitBucket } from "../modules/models.js";
export class MongoRateLimitStore implements Store {
  localKeys = false;
  private windowMs = 60000;
  constructor(public prefix: string) {}
  init(options: Options) {
    this.windowMs = options.windowMs;
  }
  private key(value: string) {
    return createHash("sha256").update(`${this.prefix}:${value}`).digest("hex");
  }
  async increment(value: string) {
    const key = this.key(value),
      now = new Date(),
      expiresAt = new Date(now.getTime() + this.windowMs);
    const update = [
      {
        $set: {
          key,
          hits: {
            $cond: [{ $gt: ["$expiresAt", now] }, { $add: ["$hits", 1] }, 1],
          },
          expiresAt: {
            $cond: [{ $gt: ["$expiresAt", now] }, "$expiresAt", expiresAt],
          },
        },
      },
    ];
    let bucket;
    try {
      bucket = await RateLimitBucket.collection.findOneAndUpdate(
        { key },
        update,
        { upsert: true, returnDocument: "after" },
      );
    } catch (error) {
      // Concurrent first hits can race the unique-key upsert. Count the losing hit too.
      if (!(error instanceof Error && "code" in error && error.code === 11000))
        throw error;
      bucket = await RateLimitBucket.collection.findOneAndUpdate(
        { key },
        update,
        { returnDocument: "after" },
      );
    }
    if (!bucket) throw new Error("Rate limit counter unavailable");
    return { totalHits: bucket.hits, resetTime: bucket.expiresAt };
  }
  async decrement(value: string) {
    await RateLimitBucket.updateOne(
      { key: this.key(value), hits: { $gt: 0 } },
      { $inc: { hits: -1 } },
    );
  }
  async resetKey(value: string) {
    await RateLimitBucket.deleteOne({ key: this.key(value) });
  }
}
