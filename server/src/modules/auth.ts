import { randomBytes, createHash } from "node:crypto";
import type { Types } from "mongoose";
import argon2 from "argon2";
import type { Request, Response, NextFunction } from "express";
import { Session, User } from "./models.js";
import type { Config } from "../config/env.js";
import { HttpError } from "../lib/errors.js";
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const hashSecret = (secret: string) =>
  argon2.hash(secret, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
export const dummyHash = hashSecret(randomBytes(32).toString("base64"));
export const cookieName = (c: Config) =>
  c.NODE_ENV === "production" ? "__Host-sv_session" : "sv_session";
export const cookieOptions = (c: Config) => ({
  httpOnly: true,
  secure: c.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
});
export function publicIdentity(user: InstanceType<typeof User>) {
  return {
    user: { id: user._id.toString(), email: user.email },
    vault: {
      vaultSalt: user.vaultSalt,
      protocolVersion: user.protocolVersion,
      kdfIterations: user.kdfIterations,
      verifier: user.verifier
        ? {
            cryptoVersion: user.verifier.cryptoVersion,
            iv: user.verifier.iv,
            encryptedData: user.verifier.encryptedData,
          }
        : undefined,
    },
  };
}
export async function issueSession(
  req: Request,
  res: Response,
  userId: Types.ObjectId,
  c: Config,
) {
  const previous = req.cookies[cookieName(c)];
  if (typeof previous === "string")
    await Session.deleteOne({ tokenHash: hashToken(previous) });
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await Session.create({ tokenHash: hashToken(token), userId, expiresAt });
  res.cookie(cookieName(c), token, { ...cookieOptions(c), expires: expiresAt });
}
export function authenticate(c: Config) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies[cookieName(c)];
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
      throw new HttpError(401, "UNAUTHENTICATED", "Please log in.");
    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    });
    const user = session && (await User.findById(session.userId));
    if (!user)
      throw new HttpError(
        401,
        "UNAUTHENTICATED",
        "Your session expired. Please log in.",
      );
    // This is a client precondition, never a source of authorization.
    const expectedUser = req.get("X-Vault-User");
    if (expectedUser && expectedUser !== user._id.toString())
      throw new HttpError(
        401,
        "SESSION_CHANGED",
        "Account changed. Reload and unlock the current account.",
      );
    res.locals.user = user;
    res.locals.sessionId = session!._id.toString();
    next();
  };
}
