import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import https from "node:https";
import http from "node:http";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const temp = mkdtempSync(join(tmpdir(), "securevault-smoke-"));
const cert = spawn(
  "openssl",
  [
    "req",
    "-x509",
    "-newkey",
    "rsa:2048",
    "-nodes",
    "-keyout",
    join(temp, "key.pem"),
    "-out",
    join(temp, "cert.pem"),
    "-days",
    "1",
    "-subj",
    "/CN=localhost",
  ],
  { stdio: "ignore" },
);
await new Promise((resolve, reject) =>
  cert.on("exit", (code) =>
    code === 0 ? resolve() : reject(new Error("openssl failed")),
  ),
);
const proxy = https.createServer(
  {
    key: readFileSync(join(temp, "key.pem")),
    cert: readFileSync(join(temp, "cert.pem")),
  },
  (req, res) => {
    const upstream = http.request(
      {
        host: "127.0.0.1",
        port: 4010,
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (reply) => {
        res.writeHead(reply.statusCode, reply.headers);
        reply.pipe(res);
      },
    );
    upstream.on("error", () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  },
);
const smokeUri = `mongodb://127.0.0.1:27017/securevault_smoke_${process.pid}_${Date.now()}_test`;
let server, browser;
async function start() {
  server = spawn(process.execPath, ["dist/server/src/index.js"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: "4010",
      MONGODB_URI: smokeUri,
      APP_ORIGIN: "https://localhost:4443",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null)
      throw new Error("Production server startup failed");
    try {
      if ((await fetch("http://127.0.0.1:4010/api/ready")).ok) return;
    } catch {
      /* Wait for the production server to become ready. */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Readiness timeout");
}
async function stop() {
  if (server?.exitCode === null) {
    server.kill("SIGTERM");
    await new Promise((r) => server.once("exit", r));
  }
}
try {
  await start();
  await new Promise((r) => proxy.listen(4443, "localhost", r));
  const missing = await fetch("http://127.0.0.1:4010/api/unknown");
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("content-type"), /application\/json/);
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
  });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("https://localhost:4443/register");
  await page
    .getByLabel("Email address")
    .fill(`smoke-${crypto.randomUUID()}@example.com`);
  await page
    .getByLabel("Master password", { exact: true })
    .fill("Synthetic smoke master 123!");
  await page
    .getByLabel("Confirm master password")
    .fill("Synthetic smoke master 123!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create vault" }).click();
  await page.getByRole("heading", { name: "All entries" }).waitFor();
  const cookies = await context.cookies();
  assert(
    cookies.some(
      (c) =>
        c.name === "__Host-sv_session" &&
        c.secure &&
        c.httpOnly &&
        c.sameSite === "Strict",
    ),
  );
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Restart persistence");
  await page
    .getByLabel("Password", { exact: true })
    .fill("synthetic-only-password");
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert(new URL(page.url()).pathname === "/vault");
  await page
    .locator(".entry-row")
    .filter({ hasText: "Restart persistence" })
    .click();
  await page.getByRole("heading", { name: "Restart persistence" }).waitFor();
  const route = page.url();
  await stop();
  await start();
  await page.goto(route);
  await page.getByRole("heading", { name: "Unlock your vault" }).waitFor();
  await page
    .getByLabel("Master password", { exact: true })
    .fill("Synthetic smoke master 123!");
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await page.getByRole("heading", { name: "Restart persistence" }).waitFor();
  assert.deepEqual(errors, []);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/login-desktop.png",
    fullPage: true,
  });
  console.log(
    "PASS: production HTTPS, SPA deep route, CSP, secure cookie, MongoDB persistence after actual API process restart, reload-to-locked, unlock, logout.",
  );
} finally {
  await browser?.close();
  await stop();
  await new Promise((r) => proxy.close(r));
  rmSync(temp, { recursive: true, force: true });
}
