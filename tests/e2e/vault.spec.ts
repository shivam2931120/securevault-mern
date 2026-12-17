import { test, expect, type Page } from "@playwright/test";
import mongoose from "mongoose";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import {
  salt,
  authSecret,
  vaultKey,
  makeVerifier,
} from "../../client/src/lib/crypto.js";
const master = "Synthetic assessment master 123!";
const secret = "synthetic-private-password-8484";
const title = "Linear workspace";
async function register(page: Page) {
  await page.goto("/register");
  await page
    .getByLabel("Email address")
    .fill(`demo-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByLabel("Confirm master password").fill(master);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create vault" }).click();
  await expect(
    page.getByRole("heading", { name: "All entries" }),
  ).toBeVisible();
}
async function createPassword(page: Page) {
  await page.getByRole("button", { name: "Add entry", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Username", { exact: true }).fill("alex@example.com");
  await page
    .getByRole("button", { name: "Generate a password", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Generate password", exact: true })
    .click();
  const generated = await page.locator("output").innerText();
  await page.getByRole("button", { name: "Insert into password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(
    generated,
  );
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByLabel("Website URL").fill("https://linear.app");
  await page.getByLabel("Tags").fill("Work, Product");
  await page.getByLabel("Add to favourites").check();
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/vault$/);
  await page.locator(".entry-row").filter({ hasText: title }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}
async function unlock(page: Page) {
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await expect(page.getByRole("button", { name: "Lock vault" })).toBeVisible();
}
test("T-10/12/13 full workflow, ciphertext inspection, storage, screenshots", async ({
  page,
  context,
}) => {
  const payloads: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) payloads.push(r.postData() ?? "");
  });
  await register(page);
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await expect(page.getByText("Your vault starts here")).toBeVisible();
  await createPassword(page);
  await page.getByRole("button", { name: "Reveal password" }).click();
  await expect(page.locator(".secret")).toHaveText(secret);
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.locator(".secret")).not.toHaveText(secret);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("Denied")) },
    }),
  );
  await page
    .getByRole("button", { name: "Copy password", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Clipboard unavailable");
  await page.getByRole("link", { name: "Edit entry" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Linear — updated");
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Linear — updated" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "All entries", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Entry type", exact: true })
    .selectOption("note");
  await page.getByLabel("Title", { exact: true }).fill("Project field notes");
  await page
    .getByLabel("Note", { exact: true })
    .fill("synthetic private note for the assessment");
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .locator(".entry-row")
    .filter({ hasText: "Project field notes" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Project field notes" }),
  ).toBeVisible();
  expect(
    await page.getByRole("button", { name: "Reveal password" }).count(),
  ).toBe(0);
  await page
    .getByRole("link", { name: "All entries", exact: true })
    .first()
    .click();
  await page.getByRole("textbox", { name: "Search entries" }).fill(secret);
  await expect(page.getByText("No matching entries")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Entry type filter").selectOption("note");
  await expect(page.locator(".entry-row")).toHaveCount(1);
  await page.getByLabel("Entry type filter").selectOption("all");
  await page.getByRole("checkbox", { name: "Favourites", exact: true }).check();
  await expect(page.locator(".entry-row")).toHaveCount(1);
  await page
    .getByRole("checkbox", { name: "Favourites", exact: true })
    .uncheck();
  await page.setViewportSize({ width: 1440, height: 900 });
  mkdirSync("docs/screenshots", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/vault-desktop.png",
    fullPage: true,
  });
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(
    page.getByRole("button", { name: "Add entry", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "docs/screenshots/vault-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "Password generator" }).click();
  await page
    .getByRole("button", { name: "Generate password", exact: true })
    .click();
  await expect(page.locator("output")).toHaveText(/.{20}/);
  await page.getByRole("button", { name: "Lock vault" }).click();
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await unlock(page);
  await expect(page.locator("output")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await unlock(page);
  const storage = await page.evaluate(async () => ({
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
    databases: await indexedDB.databases(),
    workers: (await navigator.serviceWorker.getRegistrations()).length,
  }));
  expect(storage.local).not.toContain(secret);
  expect(storage.session).not.toContain(master);
  expect(storage.databases).toEqual([]);
  expect(storage.workers).toBe(0);
  expect(payloads.join("")).not.toContain(secret);
  expect(payloads.join("")).not.toContain(master);
  expect(payloads.join("")).not.toContain("Project field notes");
  const db = await mongoose
    .createConnection(process.env.E2E_MONGODB_URI!)
    .asPromise();
  const records = await db.collection("vaultitems").find().toArray();
  expect(records.length).toBeGreaterThan(0);
  expect(JSON.stringify(records)).not.toContain(secret);
  expect(JSON.stringify(records)).not.toContain("Project field notes");
  await db.close();
  await page.getByRole("link", { name: "All entries", exact: true }).click();
  await page
    .locator(".entry-row")
    .filter({ hasText: "Project field notes" })
    .click();
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(
    page.getByRole("heading", { name: "Project field notes" }),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(
    page.getByRole("heading", { name: "All entries" }),
  ).toBeVisible();
  const who = await context.request.get("/api/auth/me");
  const email = (await who.json()).data.user.email;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "All entries" }),
  ).toBeVisible();
});
test("T-10 failed save keeps draft; conflict requires explicit discard", async ({
  page,
}) => {
  await register(page);
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Retained draft");
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.route("**/api/vault/items", (r) =>
    r.request().method() === "POST"
      ? r.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "DATABASE_UNAVAILABLE",
              message: "Database unavailable. Retry shortly.",
            },
          }),
        })
      : r.continue(),
  );
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Database unavailable");
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Retained draft",
  );
  await page.unroute("**/api/vault/items");
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .locator(".entry-row")
    .filter({ hasText: "Retained draft" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Retained draft" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Edit entry" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Conflicting draft");
  await page.route("**/api/vault/items/*", (r) =>
    r.request().method() === "PATCH"
      ? r.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "ENTRY_CONFLICT",
              message: "Entry changed. Reload before retrying.",
            },
          }),
        })
      : r.continue(),
  );
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Entry changed");
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Conflicting draft",
  );
});
test("T-11 lock during delayed refresh, cross-tab lock, idle deadline, draft cleanup", async ({
  page,
  context,
}) => {
  await register(page);
  await createPassword(page);
  await page
    .getByRole("link", { name: "All entries", exact: true })
    .first()
    .click();
  const other = await context.newPage();
  await other.goto("/vault");
  await unlock(other);
  let release: () => void = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let started: () => void = () => {};
  const seen = new Promise<void>((resolve) => {
    started = resolve;
  });
  await page.route("**/api/vault/items", async (route) => {
    started();
    await pending;
    await route.continue();
  });
  await page.getByRole("button", { name: "Refresh entries" }).click();
  await seen;
  await page.getByRole("button", { name: "Lock vault" }).click();
  release();
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await expect(
    other.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Master password", { exact: true }),
  ).toBeFocused();
  await expect(
    other.getByText(
      "Vault locked. Unsaved drafts and generated passwords were cleared.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.unroute("**/api/vault/items");
  await unlock(page);
  await expect(
    other.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Unsaved sensitive title");
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await unlock(other);
  await other.getByRole("button", { name: "Lock vault" }).click();
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Master password", { exact: true }),
  ).toBeFocused();
  await expect(
    page.getByText(
      "Vault locked. Unsaved drafts and generated passwords were cleared.",
      { exact: true },
    ),
  ).toBeVisible();
  await unlock(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
  await page.clock.install();
  await page.clock.fastForward(300001);
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await other.close();
});
test("T-15 unreadable item does not hide healthy entries", async ({
  page,
  context,
}) => {
  await register(page);
  await createPassword(page);
  await context.request.post("/api/vault/items", {
    headers: { Origin: "http://localhost:5173" },
    data: {
      id: crypto.randomUUID(),
      cryptoVersion: 1,
      iv: Buffer.alloc(12).toString("base64"),
      encryptedData: Buffer.alloc(60).toString("base64"),
    },
  });
  await page
    .getByRole("link", { name: "All entries", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Refresh entries" }).click();
  await expect(
    page.getByText("Unreadable entry", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});

test("T-06/11 expiry clears local secrets; failed logout provides a working retry", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await register(page);
  await createPassword(page);
  await page.route("**/api/auth/logout", (route) => route.abort());
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByText(/Server sign-out could not be confirmed/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/auth/logout");
  await page.getByRole("button", { name: "Retry server sign-out" }).click();
  expect((await context.request.get("/api/auth/me")).status()).toBe(401);
  await register(page);
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        error: { code: "UNAUTHENTICATED", message: "Session expired." },
      }),
    }),
  );
  await page.clock.fastForward(30001);
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Lock vault" })).toHaveCount(0);
});

test("add-entry modal stays on vault, traps focus, cancels cleanly and fits mobile", async ({
  page,
}) => {
  await register(page);
  const initialUrl = page.url();
  let creates = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/vault/items"))
      creates++;
  });
  await page
    .getByRole("textbox", { name: "Search entries" })
    .fill("keep filter");
  const add = page.getByRole("button", { name: "Add entry", exact: true });
  await add.click();
  const dialog = page.getByRole("dialog", { name: "Add an entry" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(initialUrl);
  await expect(dialog.getByLabel("Title", { exact: true })).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: "docs/screenshots/add-entry-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(
    dialog.getByRole("button", { name: "Save entry", exact: true }),
  ).toBeInViewport();
  await expect(
    dialog.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "docs/screenshots/add-entry-mobile.png",
    fullPage: true,
  });
  await dialog.getByLabel("Title", { exact: true }).fill("Discarded draft");
  await dialog.getByRole("button", { name: "Cancel", exact: true }).focus();
  await page.keyboard.press("Tab");
  // Chromium can visit browser chrome between the last and first dialog control.
  if (await page.evaluate(() => document.activeElement === document.body))
    await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Close dialog" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(
    page.getByRole("textbox", { name: "Search entries" }),
  ).toHaveValue("keep filter");
  await add.click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(initialUrl);
  expect(creates).toBe(0);
  await page.goto("/vault/new");
  await unlock(page);
  await expect(page).toHaveURL(/\/vault$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("confirmed mutations remain successful when a separate list refresh is unavailable", async ({
  page,
}) => {
  await register(page);
  let creates = 0;
  let listReads = 0;
  await page.route("**/api/vault/items", (route) => {
    if (route.request().method() === "GET") {
      listReads++;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "DATABASE_UNAVAILABLE",
            message: "Database unavailable. Retry shortly.",
          },
        }),
      });
    }
    if (route.request().method() === "POST") creates++;
    return route.continue();
  });
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Entry type", exact: true })
    .selectOption("note");
  await page.getByLabel("Title", { exact: true }).fill("Confirmed note");
  await page
    .getByRole("textbox", { name: "Note", exact: true })
    .fill("Synthetic saved content");
  await page.getByLabel("Tags").fill(Array(11).fill("repeat").join(", "));
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .locator(".entry-row")
    .filter({ hasText: "Confirmed note" })
    .click();
  await page.getByRole("link", { name: "Edit entry" }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Updated confirmed note");
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Updated confirmed note" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "All entries", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Refresh entries" }).click();
  await expect(page.getByRole("status")).toContainText("Database unavailable");
  await page
    .locator(".entry-row")
    .filter({ hasText: "Updated confirmed note" })
    .click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(page).toHaveURL(/\/vault$/);
  await expect(page.locator(".entry-row")).toHaveCount(0);
  expect(creates).toBe(1);
  expect(listReads).toBe(1);
});

async function switchCookieAccount(page: Page) {
  const email = `switch-${crypto.randomUUID()}@example.com`;
  const authSalt = salt(),
    vaultSalt = salt();
  const response = await page.context().request.post("/api/auth/register", {
    headers: { Origin: "http://localhost:5173" },
    data: {
      email,
      authSalt,
      vaultSalt,
      authSecret: await authSecret(master, authSalt),
      protocolVersion: 1,
      kdfIterations: 600000,
      verifier: await makeVerifier(await vaultKey(master, vaultSalt)),
    },
  });
  expect(response.status()).toBe(201);
  return email;
}

test("a changed cookie cannot save with another account's in-memory key", async ({
  page,
}) => {
  await register(page);
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Stale account draft");
  await page.getByLabel("Password", { exact: true }).fill(secret);
  // Simulate cookie replacement outside BroadcastChannel, without a 30-second poll.
  const email = await switchCookieAccount(page);
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  const list = await page.context().request.get("/api/vault/items");
  expect((await list.json()).data.items).toEqual([]);
  await page.goto("/vault");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await unlock(page);
  await expect(page.locator(".entry-row")).toHaveCount(0);
});

test("unlock fetches current parameters and never opens a changed account with cached identity", async ({
  page,
}) => {
  await register(page);
  await page.getByRole("button", { name: "Lock vault" }).click();
  const email = await switchCookieAccount(page);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await expect(
    page.getByText("Account changed. Unlock the current account.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Unlock your vault" }),
  ).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await unlock(page);
});

test("retry after a committed create with a lost response recovers the same entry", async ({
  page,
}) => {
  await register(page);
  let posts = 0;
  const ids: string[] = [];
  await page.route("**/api/vault/items", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    posts++;
    ids.push(route.request().postDataJSON().id);
    if (posts === 1) {
      const committed = await route.fetch();
      expect(committed.status()).toBe(201);
      await route.abort("failed");
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Lost response recovery");
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Connection failed");
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Lost response recovery",
  );
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".entry-row")).toHaveCount(1);
  expect(posts).toBe(2);
  expect(new Set(ids).size).toBe(1);
  const list = await page.context().request.get("/api/vault/items");
  expect((await list.json()).data.items).toHaveLength(1);
});

test("registration errors identify and describe the invalid field", async ({
  page,
}) => {
  await page.goto("/register");
  await page
    .getByLabel("Email address")
    .fill(`fields-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page
    .getByLabel("Confirm master password")
    .fill("Different master 123!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create vault" }).click();
  const confirm = page.getByLabel("Confirm master password");
  await expect(confirm).toHaveAttribute("aria-invalid", "true");
  await expect(confirm).toHaveAccessibleDescription("Passwords must match.");
});

test("a late protected 401 cannot expire a newer authenticated vault", async ({
  page,
}) => {
  await page.clock.install();
  await register(page);
  const email = (
    await (await page.context().request.get("/api/auth/me")).json()
  ).data.user.email;
  let release!: () => void, started!: () => void;
  const pending = new Promise<void>((r) => {
    release = r;
  });
  const seen = new Promise<void>((r) => {
    started = r;
  });
  let delayed = false;
  await page.route("**/api/auth/me", async (route) => {
    if (delayed) return route.continue();
    delayed = true;
    started();
    await pending;
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        error: { code: "UNAUTHENTICATED", message: "Old session expired." },
      }),
    });
  });
  await page.clock.fastForward(30001);
  await seen;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "All entries" }),
  ).toBeVisible();
  const stale = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/auth/me") && response.status() === 401,
  );
  release();
  await (await stale).finished();
  await page.clock.runFor(50);
  await expect(
    page.getByRole("heading", { name: "All entries" }),
  ).toBeVisible();
  expect((await page.context().request.get("/api/auth/me")).status()).toBe(200);
});

test("entry fields and generator controls stay disabled until a pending save finishes", async ({
  page,
}) => {
  await register(page);
  await page.getByRole("button", { name: "Add entry", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Pending snapshot");
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page
    .getByRole("button", { name: "Generate a password", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Generate password", exact: true })
    .click();
  let release!: () => void, started!: () => void;
  const pending = new Promise<void>((r) => {
    release = r;
  });
  const seen = new Promise<void>((r) => {
    started = r;
  });
  await page.route("**/api/vault/items", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    started();
    await pending;
    await route.continue();
  });
  await page.getByRole("button", { name: "Save entry", exact: true }).click();
  await seen;
  for (const label of [
    "Title",
    "Password",
    "Username",
    "Website URL",
    "Add to favourites",
  ])
    await expect(page.getByLabel(label, { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Tags")).toBeDisabled();
  await expect(
    page.getByRole("combobox", { name: "Entry type", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("slider")).toBeDisabled();
  for (const name of [
    "Generate password",
    "Insert into password",
    "Copy generated password",
    "Cancel",
    "Close dialog",
  ])
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: "docs/screenshots/entry-saving-desktop.png" });
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "docs/screenshots/entry-saving-mobile.png" });
  release();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator(".entry-row").filter({ hasText: "Pending snapshot" }),
  ).toBeVisible();
});

for (const transition of ["lock", "navigate"] as const)
  test(`recovery refresh cannot navigate after ${transition}`, async ({
    page,
  }) => {
    await register(page);
    await createPassword(page);
    await page.getByRole("link", { name: "Edit entry" }).click();
    await page
      .getByLabel("Title", { exact: true })
      .fill("Conflicting recovery draft");
    await page.route("**/api/vault/items/*", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({
            status: 409,
            contentType: "application/json",
            body: JSON.stringify({
              error: {
                code: "ENTRY_CONFLICT",
                message: "Entry changed. Reload before retrying.",
              },
            }),
          })
        : route.continue(),
    );
    await page.getByRole("button", { name: "Save entry", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Entry changed");
    let release!: () => void, started!: () => void;
    const pending = new Promise<void>((r) => {
      release = r;
    });
    const seen = new Promise<void>((r) => {
      started = r;
    });
    await page.route("**/api/vault/items", async (route) => {
      started();
      await pending;
      await route.continue();
    });
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Reload latest and discard draft" })
      .click();
    await seen;
    if (transition === "lock") {
      await page.getByRole("button", { name: "Lock vault" }).click();
      await expect(
        page.getByLabel("Master password", { exact: true }),
      ).toBeFocused();
    } else
      await page
        .getByRole("link", { name: "Password generator", exact: true })
        .click();
    const expectedUrl = page.url();
    const loaded = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/vault/items") &&
        response.status() === 200,
    );
    release();
    await (await loaded).finished();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    await expect(page).toHaveURL(expectedUrl);
  });

test("an abandoned login cannot open a vault after switching authentication forms", async ({
  page,
}) => {
  await register(page);
  const email = (
    await (await page.context().request.get("/api/auth/me")).json()
  ).data.user.email;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  let release!: () => void, started!: () => void;
  const pending = new Promise<void>((r) => {
    release = r;
  });
  const seen = new Promise<void>((r) => {
    started = r;
  });
  await page.route("**/api/auth/login", async (route) => {
    started();
    await pending;
    await route.continue();
  });
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await seen;
  await page.getByRole("link", { name: "Create an account" }).click();
  const completed = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/auth/login") && response.status() === 200,
  );
  release();
  await (await completed).finished();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
  await expect(page).toHaveURL(/\/register$/);
  await expect(
    page.getByRole("heading", { name: "Create your vault" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "All entries" })).toHaveCount(
    0,
  );
});
