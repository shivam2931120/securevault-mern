import { MongoRateLimitStore } from "../middleware/mongoRateLimitStore.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  envelopeSchema,
  updateSchema,
  revisionSchema,
  uuidSchema,
} from "../../../packages/shared/src/index.js";
import type { Config } from "../config/env.js";
import { VaultItem, serializeItem } from "./models.js";
import { authenticate } from "./auth.js";
import { HttpError } from "../lib/errors.js";
export function vaultRouter(
  config: Config,
  limits: { mutations: number },
  sharedLimits = false,
) {
  const router = Router();
  router.use(authenticate(config));
  const mutationLimit = rateLimit({
    windowMs: 60000,
    limit: limits.mutations,
    ...(sharedLimits ? { store: new MongoRateLimitStore("vault") } : {}),
    keyGenerator: (_req, res) => res.locals.sessionId,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many changes. Try again shortly.",
      },
    },
  });
  router.use((req, res, next) =>
    ["POST", "PATCH", "DELETE"].includes(req.method)
      ? mutationLimit(req, res, next)
      : next(),
  );
  router.get("/items", async (_req, res) => {
    const items = await VaultItem.find({ userId: res.locals.user._id })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ data: { items: items.map(serializeItem) } });
  });
  router.get("/items/:id", async (req, res) => {
    const id = uuidSchema.parse(req.params.id);
    const item = await VaultItem.findOne({
      id,
      userId: res.locals.user._id,
    }).lean();
    if (!item) throw new HttpError(404, "NOT_FOUND", "Entry not found.");
    res.json({ data: { item: serializeItem(item) } });
  });
  router.post("/items", async (req, res) => {
    const data = envelopeSchema.parse(req.body);
    const item = await VaultItem.create({
      ...data,
      userId: res.locals.user._id,
    });
    res.status(201).json({ data: { item: serializeItem(item.toObject()) } });
  });
  router.patch("/items/:id", async (req, res) => {
    const id = uuidSchema.parse(req.params.id);
    const { revision, ...data } = updateSchema.parse(req.body);
    const owner = { id, userId: res.locals.user._id };
    const item = await VaultItem.findOneAndUpdate(
      { ...owner, revision },
      { $set: data, $inc: { revision: 1 } },
      { returnDocument: "after", runValidators: true },
    ).lean();
    if (!item)
      throw new HttpError(
        (await VaultItem.exists(owner)) ? 409 : 404,
        "ENTRY_CONFLICT",
        "Entry changed or is unavailable. Reload before retrying.",
      );
    res.json({ data: { item: serializeItem(item) } });
  });
  router.delete("/items/:id", async (req, res) => {
    const id = uuidSchema.parse(req.params.id);
    const { revision } = revisionSchema.parse(req.body);
    const owner = { id, userId: res.locals.user._id };
    const item = await VaultItem.findOneAndDelete({ ...owner, revision });
    if (!item)
      throw new HttpError(
        (await VaultItem.exists(owner)) ? 409 : 404,
        "ENTRY_CONFLICT",
        "Entry changed or is unavailable. Reload before retrying.",
      );
    res.sendStatus(204);
  });

  return router;
}
