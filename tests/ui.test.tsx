// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Generator } from "../client/src/features/Generator.js";
import { api, invalidateApiRequests } from "../client/src/lib/api.js";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("T-10 accessible generator and API failure behavior", () => {
  it("requires a selected class and announces errors", () => {
    render(<Generator />);
    for (const name of ["uppercase", "lowercase", "digits", "symbols"])
      fireEvent.click(screen.getByLabelText(name));
    fireEvent.click(screen.getByRole("button", { name: "Generate password" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "at least one character class",
    );
  });
  it("generates locally and inserts only after an explicit gesture", () => {
    const insert = vi.fn();
    render(<Generator onInsert={insert} />);
    fireEvent.click(screen.getByRole("button", { name: "Generate password" }));
    expect(insert).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Insert into password" }),
    );
    expect(insert).toHaveBeenCalledWith(expect.stringMatching(/^.{20}$/));
  });
  it("announces clipboard failure honestly", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    render(<Generator />);
    fireEvent.click(screen.getByRole("button", { name: "Generate password" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Copy generated password" }),
    );
    await waitFor(() =>
      expect(screen.getByText(/Clipboard unavailable/)).toBeVisible(),
    );
  });
  it("handles 204 without parsing and reports network errors", async () => {
    const json = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status: 204, ok: true, json }),
    );
    await expect(
      api("/auth/logout", { method: "POST", body: {} }),
    ).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(api("/vault/items")).rejects.toThrow("Connection failed");
    vi.unstubAllGlobals();
  });
});

it("ignores stale 401 expiry notifications while current 401s still expire the session", async () => {
  const expired = vi.fn();
  window.addEventListener("session-expired", expired);
  let release!: (value: unknown) => void;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    ),
  );
  const pending = api("/auth/me");
  invalidateApiRequests();
  const unauthorized = {
    status: 401,
    ok: false,
    json: async () => ({ error: { message: "Expired" } }),
  };
  release(unauthorized);
  await expect(pending).rejects.toThrow("Expired");
  expect(expired).not.toHaveBeenCalled();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(unauthorized));
  await expect(api("/auth/me")).rejects.toThrow("Expired");
  expect(expired).toHaveBeenCalledTimes(1);
  window.removeEventListener("session-expired", expired);
  vi.unstubAllGlobals();
});
