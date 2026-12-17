# API reference

All paths begin `/api`. Success is `{ "data": ... }`; failures are `{ "error": { "code", "message", "fields"? } }`. No body is returned for 204. Dates serialize as ISO timestamps. Authentication is an opaque HttpOnly cookie, not a user ID in a body/header.

Every POST/PATCH/DELETE requires `Origin` exactly equal to APP_ORIGIN and `Content-Type: application/json`. Server tooling must send those headers too. Unknown keys are rejected. Body limit: 128 KiB. No permissive CORS.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | /health | — | 200 data.status = ok |
| GET | /ready | — | 200 data.database = connected, or 503 |
| POST | /auth/params | email | 200 authSalt, vaultSalt, protocolVersion, kdfIterations |
| POST | /auth/register | email, authSecret, authSalt, vaultSalt, protocolVersion=1, kdfIterations=600000, verifier | 201 identity + cookie |
| POST | /auth/login | email, authSecret | 200 identity + cookie |
| GET | /auth/me | — | 200 identity |
| POST | /auth/logout | {} | 204, revoke and clear cookie |
| GET | /vault/items | — | 200 {items: encrypted item[]} |
| GET | /vault/items/:id | — | 200 {item} |
| POST | /vault/items | envelope | 201 {item}, revision=1 |
| PATCH | /vault/items/:id | encryptedData, iv, cryptoVersion=1, revision | 200 {item}, revision incremented |
| DELETE | /vault/items/:id | revision | 204 |

Identity: `{ user: { id, email }, vault: { vaultSalt, protocolVersion, kdfIterations, verifier } }`. Verifier: `{ cryptoVersion:1, encryptedData, iv }`, exactly 39 decoded ciphertext bytes (23-byte marker plus tag). authSecret is 32 decoded bytes; salts 16 bytes, unequal. Base64 must be canonical standard encoding.

Envelope: `{ id: lowercase UUIDv4, cryptoVersion:1, encryptedData, iv }`. Ciphertext is 17–65,536 decoded bytes; IV exactly 12 bytes. Responses append revision, createdAt, updatedAt. No owner, title, type, tags, username, URL, password or notes are accepted in envelope metadata.

Statuses: 400 schema/JSON/UUID error; 401 missing/expired session or bad credentials; 403 absent/untrusted Origin; 404 unknown params email, absent item, other owner's item, or unknown API; 409 duplicate email/UUID or stale own revision; 413 oversized body; 415 non-JSON mutation; 429 limit (Retry-After header); 503 database unavailable; 500 sanitized unexpected error. API 404s never return HTML.

Limits: register 10/hour/IP, params/login shared 30/15 minutes/IP, authenticated changes 120/minute/session. Sessions last eight hours without sliding extension.

Browser vault requests include `X-Vault-User` with the identity paired to the current in-memory key. This optional precondition is compared with the authenticated session owner; a mismatch returns 401 `SESSION_CHANGED` before any item operation. It never supplies authorization or replaces the session. Owner fields in JSON remain forbidden. This closes the race where another tab replaces a shared cookie between a client session check and a write.

Duplicate UUID creates still return 409. A retrying browser keeps its draft UUID and exact encrypted attempt; it can recover a lost successful response through the owner-scoped detail endpoint only when IV, ciphertext and crypto version match. A mismatching earlier item requires explicit review rather than overwrite.

VaultItem additionally validates stored UUID/version/canonical ciphertext/IV and positive integer revisions at document save, using the shared rules. PATCH retains `runValidators: true`. These checks add protection for normal Mongoose writers; they do not replace API authentication/Zod parsing or apply automatically to raw Mongo collection operations. The server cannot validate decrypted content, correct AAD/authentication tags, intended encryption key or IV randomness without that key.
