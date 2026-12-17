import { describe, it, expect } from "vitest";
import {
  contentSchema,
  envelopeSchema,
  registerSchema,
} from "../packages/shared/src/index.js";
import {
  salt,
  authSecret,
  vaultKey,
  makeVerifier,
  verifyKey,
  encryptEntry,
  decryptEntry,
  encode,
  decode,
} from "../client/src/lib/crypto.js";
import { classes, generatePassword } from "../client/src/lib/generator.js";
const content = {
  type: "password" as const,
  title: "  Example  ",
  username: "person",
  password: "  preserve spaces  ",
  url: "https://example.com",
  tags: [" test ", "test"],
  favourite: true,
};
describe("T-01 shared schemas", () => {
  it("trims only designated fields, deduplicates tags, preserves passwords/notes", () => {
    expect(contentSchema.parse(content)).toMatchObject({
      title: "Example",
      password: content.password,
      tags: ["test"],
    });
    expect(
      contentSchema.parse({ ...content, tags: Array(11).fill(" test ") }).tags,
    ).toEqual(["test"]);
    expect(
      contentSchema.parse({
        type: "note",
        title: "A",
        notes: "  a\n ",
        tags: [],
        favourite: false,
      }),
    ).toHaveProperty("notes", "  a\n ");
  });
  it("rejects field limits, unsafe links, malformed envelopes and owner injection", () => {
    for (const patch of [
      { title: "" },
      { title: "a".repeat(101) },
      { password: "" },
      { password: "x".repeat(513) },
      { username: "x".repeat(255) },
      { url: "javascript:alert(1)" },
      { tags: Array.from({ length: 11 }, (_, i) => `tag${i}`) },
      { tags: ["x".repeat(25)] },
      { userId: "forged" },
    ])
      expect(contentSchema.safeParse({ ...content, ...patch }).success).toBe(
        false,
      );
    const valid = {
      id: crypto.randomUUID(),
      cryptoVersion: 1,
      encryptedData: encode(new Uint8Array(30)),
      iv: encode(new Uint8Array(12)),
    };
    for (const patch of [
      { id: "bad" },
      { iv: "AB==" },
      { iv: encode(new Uint8Array(11)) },
      { encryptedData: "non-base64" },
      { cryptoVersion: 2 },
      { userId: "forged" },
    ])
      expect(envelopeSchema.safeParse({ ...valid, ...patch }).success).toBe(
        false,
      );
    expect(
      registerSchema.safeParse({
        email: "a@b.com",
        authSecret: encode(new Uint8Array(32)),
        authSalt: encode(new Uint8Array(16)),
        vaultSalt: encode(new Uint8Array(16)),
        protocolVersion: 1,
        kdfIterations: 600000,
        verifier: {
          cryptoVersion: 1,
          iv: valid.iv,
          encryptedData: encode(new Uint8Array(39)),
        },
      }).success,
    ).toBe(false);
  });
});
describe("T-02/03 protocol at production KDF settings", () => {
  it("round trips both types, separates roles and authenticates IV/ciphertext/AAD", async () => {
    const password = "Synthetic master 123!";
    const a = salt(),
      v = salt();
    const secret = await authSecret(password, a),
      key = await vaultKey(password, v);
    expect(secret).not.toBe(await authSecret(password, v));
    expect(key.extractable).toBe(false);
    expect(key.usages).toEqual(["encrypt", "decrypt"]);
    const verifier = await makeVerifier(key);
    await verifyKey(key, verifier);
    await expect(
      verifyKey(await vaultKey("Wrong master password", v), verifier),
    ).rejects.toThrow();
    for (const c of [
      content,
      {
        type: "note" as const,
        title: "Note",
        notes: "private note",
        tags: [],
        favourite: false,
      },
    ]) {
      const id = crypto.randomUUID(),
        item = await encryptEntry(key, id, c);
      expect(await decryptEntry(key, item)).toEqual(contentSchema.parse(c));
      const stored = {
        ...item,
        revision: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      expect(await decryptEntry(key, stored)).toEqual(contentSchema.parse(c));
      expect((await encryptEntry(key, id, c)).iv).not.toBe(item.iv);
      const corrupted = decode(item.encryptedData);
      corrupted[corrupted.length - 1] ^= 1;
      for (const patch of [
        { id: crypto.randomUUID() },
        { encryptedData: encode(corrupted) },
        { iv: encode(crypto.getRandomValues(new Uint8Array(12))) },
      ])
        await expect(
          decryptEntry(key, { ...item, ...patch }),
        ).rejects.toThrow();
    }
  });
});
describe("T-04 password generation", () => {
  it("covers enabled classes and excludes disabled classes", () => {
    for (const enabled of [
      ["digits"],
      ["uppercase", "lowercase", "digits", "symbols"],
    ] as (keyof typeof classes)[][])
      for (let i = 0; i < 100; i++) {
        const result = generatePassword(20, enabled);
        expect(result).toHaveLength(20);
        for (const k of enabled)
          expect([...result].some((c) => classes[k].includes(c))).toBe(true);
        expect(
          [...result].every((c) => enabled.some((k) => classes[k].includes(c))),
        ).toBe(true);
      }
  });
  it("rejects invalid settings", () => {
    expect(() => generatePassword(11, ["digits"])).toThrow();
    expect(() => generatePassword(65, ["digits"])).toThrow();
    expect(() => generatePassword(20, [])).toThrow();
  });
});
