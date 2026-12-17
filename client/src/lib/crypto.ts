import {
  contentSchema,
  envelopeSchema,
  verifierSchema,
  type Content,
  type Envelope,
} from "../../../packages/shared/src/index.js";
const encoder = new TextEncoder();
export const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes));
export const decode = (value: string) =>
  Uint8Array.from(atob(value), (v) => v.charCodeAt(0));
export const salt = () => encode(crypto.getRandomValues(new Uint8Array(16)));
async function material(password: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"],
  );
}
const params = (salt: string) => ({
  name: "PBKDF2",
  hash: "SHA-256",
  salt: decode(salt),
  iterations: 600000,
});
export async function authSecret(password: string, salt: string) {
  return encode(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        params(salt),
        await material(password),
        256,
      ),
    ),
  );
}
export async function vaultKey(password: string, salt: string) {
  return crypto.subtle.deriveKey(
    params(salt),
    await material(password),
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function encryptText(key: CryptoKey, text: string, aad: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: encoder.encode(aad),
      tagLength: 128,
    },
    key,
    encoder.encode(text),
  );
  return {
    cryptoVersion: 1 as const,
    iv: encode(iv),
    encryptedData: encode(new Uint8Array(data)),
  };
}
async function decryptText(
  key: CryptoKey,
  envelope: { iv: string; encryptedData: string },
  aad: string,
) {
  const bytes = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: decode(envelope.iv),
      additionalData: encoder.encode(aad),
      tagLength: 128,
    },
    key,
    decode(envelope.encryptedData),
  );
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}
export const makeVerifier = (key: CryptoKey) =>
  encryptText(key, "securevault:v1:verified", "securevault:v1:verifier");
export async function verifyKey(key: CryptoKey, verifier: unknown) {
  if (
    (await decryptText(
      key,
      verifierSchema.parse(verifier),
      "securevault:v1:verifier",
    )) !== "securevault:v1:verified"
  )
    throw new Error("Invalid vault verifier");
}
export async function encryptEntry(
  key: CryptoKey,
  id: string,
  content: Content,
) {
  return envelopeSchema.parse({
    id,
    ...(await encryptText(
      key,
      JSON.stringify(contentSchema.parse(content)),
      `securevault:v1:${id}`,
    )),
  });
}
export async function decryptEntry(key: CryptoKey, envelope: Envelope) {
  const { id, cryptoVersion, encryptedData, iv } = envelope;
  // Stored responses also carry revision/timestamps; authenticate only the envelope.
  const valid = envelopeSchema.parse({ id, cryptoVersion, encryptedData, iv });
  return contentSchema.parse(
    JSON.parse(await decryptText(key, valid, `securevault:v1:${valid.id}`)),
  );
}
