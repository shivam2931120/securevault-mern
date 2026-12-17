import { beforeAll, afterAll, it, expect, vi } from "vitest";
import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { createHandler } from "../api/index.js";
import { connectDatabase } from "../server/src/lib/database.js";
import { User } from "../server/src/modules/models.js";
const uri = `mongodb://127.0.0.1:27017/securevault_function_${process.pid}_${Date.now()}_test`;
const origin = "https://vault.example.com";
const app = express();

beforeAll(async () => {
  vi.stubEnv("MONGODB_URI", uri);
  vi.stubEnv("APP_ORIGIN", origin);
  vi.stubEnv("TRUST_PROXY_HOPS", "0");
  app.use(createHandler());
  await Promise.all(Array.from({ length: 10 }, () => connectDatabase(uri)));
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await mongoose.disconnect();
});
it("serves the production API through a listener-free warm function", async () => {
  const logged = vi.spyOn(console, "error");
  expect((await request(app).get("/api/health")).status).toBe(200);
  expect((await request(app).get("/api/ready")).status).toBe(200);
  const data = {
    email: "function@example.com",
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
  };
  const result = await request(app)
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(data);
  expect(result.status).toBe(201);
  expect(await User.countDocuments()).toBe(1);
  const cookie = result.headers["set-cookie"][0].split(";")[0];
  expect(cookie).toMatch(/^__Host-sv_session=/);
  expect(
    (await request(app).get("/api/auth/me").set("Cookie", cookie)).status,
  ).toBe(200);
  expect((await request(app).get("/api/missing")).status).toBe(404);
  expect(
    (await request(app).post("/api/auth/params").send({ email: data.email }))
      .status,
  ).toBe(403);
  expect(logged).not.toHaveBeenCalled();
  logged.mockRestore();
  vi.stubEnv("MONGODB_URI", undefined);
  const unconfigured = express();
  unconfigured.use(createHandler());
  expect((await request(unconfigured).get("/api/ready")).status).toBe(503);
  expect((await request(unconfigured).get("/api/health")).status).toBe(200);
});
