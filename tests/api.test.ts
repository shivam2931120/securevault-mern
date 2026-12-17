import { beforeAll, afterAll, beforeEach, describe, it, expect } from "vitest";
import mongoose from "mongoose";
import request from "supertest";
import { randomBytes } from "node:crypto";
import { createApp } from "../server/src/app.js";
import {
  User,
  Session,
  VaultItem,
  RateLimitBucket,
} from "../server/src/modules/models.js";
import { hashToken } from "../server/src/modules/auth.js";
import type { Config } from "../server/src/config/env.js";
const uri =
  process.env.TEST_MONGODB_URI ??
  `mongodb://127.0.0.1:27017/securevault_${process.pid}_${randomBytes(4).toString("hex")}_test`;
const database = new URL(uri).pathname.slice(1);
if (!/^securevault_[a-z0-9_]*_test$/.test(database))
  throw new Error("Refusing cleanup of a non-test database");
const config: Config = {
  NODE_ENV: "test",
  TRUST_PROXY_HOPS: 0,
  PORT: 4000,
  MONGODB_URI: uri,
  APP_ORIGIN: "http://localhost:5173",
  SESSION_TTL_HOURS: 8,
};
const app = createApp(config);
const origin = config.APP_ORIGIN;
const body = (email = "a@example.com") => ({
  email,
  authSecret: randomBytes(32).toString("base64"),
  authSalt: randomBytes(16).toString("base64"),
  vaultSalt: randomBytes(16).toString("base64"),
  protocolVersion: 1,
  kdfIterations: 600000,
  verifier: {
    cryptoVersion: 1,
    iv: randomBytes(12).toString("base64"),
    encryptedData: randomBytes(39).toString("base64"),
  },
});
const item = () => ({
  id: crypto.randomUUID(),
  cryptoVersion: 1,
  iv: randomBytes(12).toString("base64"),
  encryptedData: randomBytes(80).toString("base64"),
});
async function account(email = "a@example.com") {
  const agent = request.agent(app),
    data = body(email);
  const result = await agent
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(data);
  expect(result.status).toBe(201);
  return { agent, data, result };
}
beforeAll(async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    User.init(),
    Session.init(),
    VaultItem.init(),
    RateLimitBucket.init(),
  ]);
});
beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Session.deleteMany({}),
    VaultItem.deleteMany({}),
    RateLimitBucket.deleteMany({}),
  ]);
});
afterAll(async () => {
  await mongoose.disconnect();
});
describe("T-05/06 authentication and sessions", () => {
  it("normalizes email, hashes secrets, restores identity, revokes replaced sessions and logout", async () => {
    const { agent, data, result } = await account("  Person@Example.com  ");
    expect(result.body.data.user.email).toBe("person@example.com");
    const cookie = result.headers["set-cookie"][0];
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/");
    expect(cookie).not.toContain("Secure;");
    expect(result.headers["cache-control"]).toBe("no-store");
    const record = await User.findOne().select("+authSecretHash").lean();
    expect(record?.authSecretHash).toMatch(
      /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/,
    );
    expect(record?.authSecretHash).not.toContain(data.authSecret);
    expect((await agent.get("/api/auth/me")).status).toBe(200);
    expect(
      (await agent.post("/api/auth/register").set("Origin", origin).send(data))
        .status,
    ).toBe(409);
    expect(
      (
        await agent
          .post("/api/auth/login")
          .set("Origin", origin)
          .send({
            email: "person@example.com",
            authSecret: randomBytes(32).toString("base64"),
          })
      ).status,
    ).toBe(401);
    expect(
      (
        await agent
          .post("/api/auth/login")
          .set("Origin", origin)
          .send({ email: "missing@example.com", authSecret: data.authSecret })
      ).status,
    ).toBe(401);
    const login = await agent
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({ email: "person@example.com", authSecret: data.authSecret });
    expect(login.status).toBe(200);
    expect(await Session.countDocuments()).toBe(1);
    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Cookie", cookie.split(";")[0])
      ).status,
    ).toBe(401);
    const sessions = await Session.find().select("+tokenHash").lean();
    expect(sessions[0].tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(
      (await agent.post("/api/auth/logout").set("Origin", origin).send({}))
        .status,
    ).toBe(204);
    expect(await Session.countDocuments()).toBe(0);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });
  it("checks expiry independently of TTL and invalidates a deleted user", async () => {
    const { agent } = await account();
    await Session.updateMany(
      {},
      { $set: { expiresAt: new Date(Date.now() - 1) } },
    );
    expect((await agent.get("/api/vault/items")).status).toBe(401);
    const b = await account("b@example.com");
    await User.deleteMany({});
    expect((await b.agent.get("/api/auth/me")).status).toBe(401);
    expect(
      (
        await request(app)
          .get("/api/auth/me")
          .set("Cookie", "sv_session=invalid")
      ).status,
    ).toBe(401);
  });
  it("sets production __Host cookie flags", async () => {
    const production = createApp({
      ...config,
      NODE_ENV: "production",
      APP_ORIGIN: "https://vault.example.com",
    });
    const result = await request(production)
      .post("/api/auth/register")
      .set("Origin", "https://vault.example.com")
      .send(body());
    expect(result.headers["set-cookie"][0]).toContain("__Host-sv_session=");
    expect(result.headers["set-cookie"][0]).toContain("Secure");
  });
});
describe("T-07/08 real MongoDB encrypted CRUD and ownership", () => {
  it("persists ciphertext, filters ownership, rejects forged owner and stale revisions atomically", async () => {
    const a = await account(),
      b = await account("b@example.com"),
      envelope = item();
    expect((await request(app).get("/api/vault/items")).status).toBe(401);
    expect(
      (
        await a.agent
          .post("/api/vault/items")
          .set("Origin", origin)
          .send({ ...envelope, userId: "forged" })
      ).status,
    ).toBe(400);
    const created = await a.agent
      .post("/api/vault/items")
      .set("Origin", origin)
      .send(envelope);
    expect(created.status).toBe(201);
    expect(created.body.data.item.revision).toBe(1);
    expect(created.body.data.item.userId).toBeUndefined();
    expect(
      (
        await a.agent
          .post("/api/vault/items")
          .set("Origin", origin)
          .send(envelope)
      ).status,
    ).toBe(409);
    expect((await b.agent.get(`/api/vault/items/${envelope.id}`)).status).toBe(
      404,
    );
    const { id, ...encrypted } = envelope;
    const update = { ...encrypted, revision: 1 };
    expect(
      (
        await b.agent
          .patch(`/api/vault/items/${id}`)
          .set("Origin", origin)
          .send(update)
      ).status,
    ).toBe(404);
    expect(
      (
        await b.agent
          .delete(`/api/vault/items/${id}`)
          .set("Origin", origin)
          .send({ revision: 1 })
      ).status,
    ).toBe(404);
    const staleAccountWrite = await b.agent
      .post("/api/vault/items")
      .set("Origin", origin)
      .set("X-Vault-User", a.result.body.data.user.id)
      .send(item());
    expect(staleAccountWrite.status).toBe(401);
    expect(staleAccountWrite.body.error.code).toBe("SESSION_CHANGED");
    expect((await b.agent.get("/api/vault/items")).body.data.items).toEqual([]);
    const concurrent = await Promise.all(
      [1, 2].map(() =>
        a.agent
          .patch(`/api/vault/items/${id}`)
          .set("Origin", origin)
          .send(update),
      ),
    );
    expect(concurrent.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      (
        await a.agent
          .delete(`/api/vault/items/${id}`)
          .set("Origin", origin)
          .send({ revision: 1 })
      ).status,
    ).toBe(409);
    const record = await VaultItem.findOne().lean();
    expect(record?.encryptedData).toBe(envelope.encryptedData);
    expect(Object.keys(record!)).not.toContain("title");
    expect(
      (await a.agent.get(`/api/vault/items/${id}`)).body.data.item.revision,
    ).toBe(2);
    expect(
      (
        await a.agent
          .delete(`/api/vault/items/${id}`)
          .set("Origin", origin)
          .send({ revision: 2 })
      ).status,
    ).toBe(204);
    expect(await VaultItem.countDocuments()).toBe(0);
  });
});
describe("item model validation behind the API boundary", () => {
  it("rejects malformed direct model saves and validated updates without changing persisted data", async () => {
    const { result } = await account();
    const userId = result.body.data.user.id;
    const envelope = item();
    const valid = await VaultItem.create({ ...envelope, userId });
    expect(valid.revision).toBe(1);
    for (const patch of [
      { id: "invalid" },
      { id: "ABCDEFAB-1234-4321-8ABC-ABCDEFABCDEF" },
      { cryptoVersion: 2 },
      { encryptedData: "invalid-base64" },
      { encryptedData: randomBytes(16).toString("base64") },
      { encryptedData: randomBytes(65537).toString("base64") },
      { iv: randomBytes(11).toString("base64") },
      { revision: 0 },
      { revision: -1 },
      { revision: 1.5 },
    ]) {
      await expect(
        VaultItem.create({ ...envelope, userId, ...patch }),
      ).rejects.toMatchObject({ name: "ValidationError" });
    }
    await expect(
      VaultItem.findOneAndUpdate(
        { id: envelope.id, userId },
        { $set: { iv: "invalid" } },
        { runValidators: true },
      ),
    ).rejects.toMatchObject({ name: "ValidationError" });
    expect(await VaultItem.countDocuments()).toBe(1);
    expect((await VaultItem.findOne({ id: envelope.id }).lean())?.iv).toBe(
      envelope.iv,
    );
  });
});
describe("T-09 protections and T-15/16 operational behavior", () => {
  it("rejects missing/bad Origin, wrong content type, oversize JSON, malformed IDs and unknown routes", async () => {
    for (const o of [undefined, "https://evil.example"]) {
      const r = request(app).post("/api/auth/params");
      if (o) r.set("Origin", o);
      expect((await r.send({ email: "a@example.com" })).status).toBe(403);
    }
    expect(
      (
        await request(app)
          .post("/api/auth/params")
          .set("Origin", origin)
          .set("Content-Type", "text/plain")
          .send("x")
      ).status,
    ).toBe(415);
    expect(
      (
        await request(app)
          .post("/api/auth/params")
          .set("Origin", origin)
          .send({ email: "x".repeat(140000) })
      ).status,
    ).toBe(413);
    const a = await account();
    expect((await a.agent.get("/api/vault/items/invalid")).status).toBe(400);
    const missing = await request(app).get("/api/unknown");
    expect(missing.status).toBe(404);
    expect(missing.type).toBe("application/json");
    expect(missing.headers["content-security-policy"]).not.toContain(
      "unsafe-eval",
    );
    expect((await request(app).get("/api/ready")).status).toBe(200);
  });
  it("enforces auth, registration and session mutation limits", async () => {
    const limited = createApp(config, {
        registration: 1,
        auth: 1,
        mutations: 1,
        windowMs: 5000,
      }),
      agent = request.agent(limited),
      data = body();
    expect(
      (await agent.post("/api/auth/register").set("Origin", origin).send(data))
        .status,
    ).toBe(201);
    expect(
      (
        await agent
          .post("/api/auth/register")
          .set("Origin", origin)
          .send(body("b@example.com"))
      ).status,
    ).toBe(429);
    expect(
      (
        await agent
          .post("/api/auth/params")
          .set("Origin", origin)
          .send({ email: data.email })
      ).status,
    ).toBe(200);
    const exceeded = await agent
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({ email: data.email, authSecret: data.authSecret });
    expect(exceeded.status).toBe(429);
    expect(exceeded.headers["retry-after"]).toBeDefined();
    expect(
      (await agent.post("/api/vault/items").set("Origin", origin).send(item()))
        .status,
    ).toBe(201);
    expect(
      (await agent.post("/api/vault/items").set("Origin", origin).send(item()))
        .status,
    ).toBe(429);
  });
  it("reports database disconnect, preserves records across reconnect, and hashes tokens deterministically", async () => {
    const a = await account();
    await a.agent.post("/api/vault/items").set("Origin", origin).send(item());
    await mongoose.disconnect();
    expect((await request(app).get("/api/health")).status).toBe(200);
    expect((await request(app).get("/api/ready")).status).toBe(503);
    expect((await a.agent.get("/api/vault/items")).status).toBe(503);
    await mongoose.connect(uri);
    expect(
      (await a.agent.get("/api/vault/items")).body.data.items,
    ).toHaveLength(1);
    expect(hashToken("token")).toHaveLength(64);
  });
});

describe("serverless shared rate limits", () => {
  it("shares atomic counters between independent app instances and expires windows", async () => {
    const settings = {
      registration: 10,
      auth: 3,
      mutations: 120,
      windowMs: 5000,
    };
    const a = createApp(config, settings, {
      serveClient: false,
      sharedLimits: true,
    });
    const b = createApp(config, settings, {
      serveClient: false,
      sharedLimits: true,
    });
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        request(i % 2 ? a : b)
          .post("/api/auth/params")
          .set("Origin", origin)
          .send({ email: "missing@example.com" }),
      ),
    );
    expect(results.filter((r) => r.status === 404)).toHaveLength(3);
    expect(results.filter((r) => r.status === 429)).toHaveLength(7);
    const bucket = await RateLimitBucket.findOne().lean();
    expect(bucket?.hits).toBe(10);
    expect(bucket?.key).toMatch(/^[a-f0-9]{64}$/);
    await RateLimitBucket.updateMany({}, { $set: { expiresAt: new Date(0) } });
    expect(
      (
        await request(b)
          .post("/api/auth/params")
          .set("Origin", origin)
          .send({ email: "missing@example.com" })
      ).status,
    ).toBe(404);
  });
});
