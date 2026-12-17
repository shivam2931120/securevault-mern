import { it, expect } from "vitest";
import { readConfig } from "../server/src/config/env.js";
it("refuses missing DB, malformed origin, unsupported TTL and insecure production", () => {
  const base = {
    MONGODB_URI: "mongodb://127.0.0.1:27017/test",
    APP_ORIGIN: "http://localhost:5173",
  };
  expect(() => readConfig({ ...base, MONGODB_URI: undefined })).toThrow();
  expect(() =>
    readConfig({ ...base, APP_ORIGIN: "http://localhost:5173/" }),
  ).toThrow();
  expect(() => readConfig({ ...base, NODE_ENV: "production" })).toThrow();
  expect(() => readConfig({ ...base, SESSION_TTL_HOURS: "9" })).toThrow();
  expect(readConfig(base).TRUST_PROXY_HOPS).toBe(0);
});
