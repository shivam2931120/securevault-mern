import mongoose from "mongoose";
import {
  envelopeSchema,
  revisionSchema,
} from "../../../packages/shared/src/index.js";
mongoose.set("bufferTimeoutMS", 500);
const verifier = new mongoose.Schema(
  {
    cryptoVersion: { type: Number, required: true },
    encryptedData: { type: String, required: true },
    iv: { type: String, required: true },
  },
  { _id: false, strict: "throw" },
);
const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    authSecretHash: { type: String, required: true, select: false },
    authSalt: { type: String, required: true },
    vaultSalt: { type: String, required: true },
    protocolVersion: { type: Number, required: true },
    kdfIterations: { type: Number, required: true },
    verifier: { type: verifier, required: true },
  },
  { timestamps: true, strict: "throw" },
);
const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true, select: false },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { strict: "throw" },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const itemSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      validate: (value: string) =>
        envelopeSchema.shape.id.safeParse(value).success,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    cryptoVersion: {
      type: Number,
      required: true,
      validate: (value: number) =>
        envelopeSchema.shape.cryptoVersion.safeParse(value).success,
    },
    encryptedData: {
      type: String,
      required: true,
      validate: (value: string) =>
        envelopeSchema.shape.encryptedData.safeParse(value).success,
    },
    iv: {
      type: String,
      required: true,
      validate: (value: string) =>
        envelopeSchema.shape.iv.safeParse(value).success,
    },
    revision: {
      type: Number,
      required: true,
      default: 1,
      validate: (value: number) =>
        revisionSchema.shape.revision.safeParse(value).success,
    },
  },
  { timestamps: true, strict: "throw" },
);
itemSchema.index({ userId: 1, updatedAt: -1 });
export const User = mongoose.model("User", userSchema);
export const Session = mongoose.model("Session", sessionSchema);
export const VaultItem = mongoose.model("VaultItem", itemSchema);
export function serializeItem(item: Record<string, unknown>) {
  const {
    id,
    cryptoVersion,
    encryptedData,
    iv,
    revision,
    createdAt,
    updatedAt,
  } = item;
  return {
    id,
    cryptoVersion,
    encryptedData,
    iv,
    revision,
    createdAt,
    updatedAt,
  };
}

const rateLimitSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    hits: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { strict: "throw" },
);
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimitBucket = mongoose.model(
  "RateLimitBucket",
  rateLimitSchema,
);
