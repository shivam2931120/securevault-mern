# SecureVault MERN — Technical Requirements Document

Version: 1.1 · Original specification 16 December 2026; session amendments 18 December 2026

Current repository contract incorporates the user’s Vercel/Atlas deployment and modal-entry instructions; original root inputs are preserved. See [compliance audit](COMPLIANCE-AUDIT.md).

## 1. Engineering objective and boundaries

Implement a real MERN application from the accompanying PRD. React is the client; Express on Node owns authentication, authorization, API handling, and MongoDB access. MongoDB is required in development, integration tests, and any demo claimed as complete. No mock persistence or Supabase fallback is permitted in the submitted path.

The existing repository uses Next.js and a Supabase/mock abstraction. Its UI and selected helpers may be reused after review, but old backend routes and crypto assumptions must not be copied wholesale. In particular, a caller-supplied userId is never proof of identity. A clean independent sibling checkout/repository is the default; preserve the original project. Do not rewrite its main branch. An implementation on an authorized feature branch is acceptable when explicitly selected.

This is a demonstration of browser-encrypted storage, not a security audit or a claim of a formally verified zero-knowledge authentication protocol. New accounts only: existing ciphertext, credentials, and Supabase users are not migrated.

## 2. Stack and structure

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node 24 LTS, latest compatible security patch | Stable baseline; pin in .nvmrc and engines, verify before install |
| Language | TypeScript with strict checks | Readable contracts across client/server |
| Package management | npm workspaces and one committed package-lock.json | One reproducible install |
| Client | React + Vite + React Router | Clear React frontend without Next.js backend ambiguity |
| Styling | Tailwind CSS, compatible version pinned | Reuse visual direction; avoid mixing major-version configs |
| Server | Express 5 | Explicit required backend |
| Database | MongoDB + Mongoose | Persistent documents, indexes, validation |
| Validation | Zod | Shared content types and strict API input validation |
| Crypto | Native browser Web Crypto | PBKDF2 and AES-GCM using browser primitives |
| Server credential hashing | Argon2id | Hash a derived authentication secret |
| Sessions | Opaque random tokens, SHA-256 hashes stored in MongoDB | Simple revocation and no JWT refresh flow |
| Tests | Vitest, React Testing Library, Supertest, Playwright | Unit, integration, component, and real-browser checks |
| CI | GitHub Actions with MongoDB service | Reproducible checks against actual MongoDB |

Confirm package versions and runtime compatibility from official documentation when implementing, then pin compatible exact dependencies and commit the lockfile. Never assert a version was tested merely because this document names it. Use a supported official MongoDB image and pin a specific tested tag in compose/CI, not latest.

Expected layout:

```text
securevault-mern/
  client/src/{app,components,features,lib}/
  server/src/{config,middleware,modules,lib}/
  packages/shared/src/
  tests/e2e/
  docs/{screenshots,code0-evidence}/
  .github/workflows/ci.yml
  .env.example
  .nvmrc
  compose.yaml
  package.json
  package-lock.json
  README.md
```

Use modules for auth and vault. Controllers parse requests and send responses; services enforce workflows; Mongoose models handle queries. Do not add generic repositories, event buses, microservices, Redux, or abstractions without a concrete need. A React context/reducer with nonpersisted state is sufficient. Shared code must not import server-only libraries into the browser bundle.

## 3. Deployment and trust boundary

Production: one HTTPS origin. On Vercel, static hosting serves the built React client and /api is rewritten to a listener-free Express Node function; SPA fallback excludes /api. MongoDB connections/index initialization are shared across warm concurrent invocations and rate limits use shared Mongo counters. Standalone Node/Docker still uses Express for both API and built client. Development: Vite at localhost:5173 proxies /api to Express at localhost:4000. Client uses relative /api URLs and credentials: same-origin. No wildcard credentialed CORS or browser-accessible Mongo URI.

```mermaid
flowchart TD
  U["React UI"] --> C["Browser crypto and memory"]
  C -->|"HTTPS: auth secret or ciphertext"| A["Express API"]
  A --> S["Session and ownership checks"]
  S --> M["MongoDB"]
```

The browser sees plaintext while unlocked. Server sees the normalized email, public KDF salts, derived login secret during auth requests, session information, encrypted verifier, item UUIDs, ciphertext, IVs, revisions, sizes, and timestamps. It does not receive the master password, vault encryption key, or plaintext entry contents. A database thief can still attempt offline password guessing; use a strong master password and explicit KDF parameters. A stolen authentication secret is replayable for login; TLS, careful handling, and rate limiting are required. This is not a PAKE.

## 4. Browser crypto protocol v1

### 4.1 Key separation

One master password is typed by the user. Preserve it exactly; never trim, lowercase, silently Unicode-normalize, log, persist, or send it.

On registration, generate two independently random 16-byte salts with crypto.getRandomValues: authSalt and vaultSalt. Reject equal salts in the registration schema. Set protocolVersion=1, kdf=PBKDF2-SHA256, iterations=600000.

- Authentication secret: PBKDF2-SHA256(masterPassword, authSalt, 600000), output 256 bits. Encode as canonical base64 for transport. This is a credential, not an encryption key.
- Encryption key: PBKDF2-SHA256(masterPassword, vaultSalt, 600000), derive a nonextractable 256-bit AES-GCM CryptoKey with encrypt/decrypt usages.
- Independent salts separate the derivations. Never use the authentication secret or its server hash as the vault encryption key.
- Server stores an Argon2id hash of the authentication secret; start with memoryCost=19456 KiB, timeCost=2, parallelism=1. Use the library's random salt and encoded hash output. Record actual measured behaviour.
- Run derivation asynchronously, prevent duplicate submissions, and measure on the target browser. Both derivations cost time. Do not silently lower parameters to speed up tests or weaker devices; tests may inject a low-cost test-only adapter in unit tests, while full-browser acceptance uses production parameters.

All protocol parameters are fixed/allowlisted for v1, not arbitrary request-selected work factors. Reject unsupported versions before expensive work. Future upgrades require a deliberate migration, which is out of scope.

### 4.2 Verifier and encrypted envelopes

During registration encrypt the fixed UTF-8 marker securevault:v1:verified using the vault key, a fresh 12-byte random IV, AES-GCM with a 128-bit tag, and additional authenticated data (AAD) securevault:v1:verifier. Store the encrypted verifier and IV in the user record. It lets the browser verify a locally derived key; it is not server authentication.

For each entry, generate its UUID v4 in the browser before encryption. Serialize validated entry content as UTF-8 JSON. Encrypt with AES-256-GCM, a fresh random 12-byte IV on every create/update, tagLength=128, and AAD equal to the UTF-8 string securevault:v1:<item UUID>. The ciphertext returned by Web Crypto already includes the tag. Encode the ciphertext and IV as canonical standard base64.

Envelope:

```json
{
  "id": "a UUID v4 generated by the browser",
  "cryptoVersion": 1,
  "encryptedData": "base64 ciphertext including authentication tag",
  "iv": "base64 12-byte IV"
}
```

Generate UUIDs/IVs through crypto APIs only. Reusing an IV with the same key is forbidden. Include tests for regenerated IVs and ciphertext tamper detection. Validate decrypted JSON against the shared content schema; successful AES decryption alone does not imply valid app data.

Content is a strict discriminated union:
- password: type, title, username, password, url, tags, favourite.
- note: type, title, notes, tags, favourite.

Field limits match W-03 in the PRD. Type, title, tags, and favourite live inside ciphertext, not in API metadata. Unknown fields are rejected. Input trimming applies only where specified; passwords and note content retain meaningful whitespace. URL is rendered as a link only after http/https validation, with safe external-link attributes. Never inject note content with raw HTML.

### 4.3 Memory, lifecycle, and search

Keep the CryptoKey and decrypted entries only in nonpersisted browser memory. Clear master-password form fields and temporary auth-secret references after use; never claim guaranteed physical erasure in JavaScript. No keys/secrets/plaintext in storage, URLs, analytics, console output, error telemetry, service workers, or persisted state.

Auth states: booting, anonymous, authenticated-locked, authenticated-unlocked. Session restoration yields authenticated-locked. Unlock fetches the authenticated user's stored vault parameters and verifier, derives only the vault key, verifies the marker locally, and then fetches/decrypts entries. A failed verifier never shows vault content. No client-only comparison may establish server identity.

Lock clears plaintext entry caches, selected detail state, form drafts, search query, password reveal flags, generated password output, and key references. Make async decryption/requests generation-aware: discard results started before lock/logout so late promises cannot repopulate secrets. Abandon unsaved sensitive forms on lock and explain this behaviour.

Use a last-activity timestamp and timer plus visibility/focus checks. Five minutes without activity locks. Session expires independently after eight hours. Cross-tab lock/logout signals through BroadcastChannel contain only event names, not secrets; local timestamps avoid tab-message loops. An unlock in one tab must not transfer its key to another tab. Check the deadline on visibility return before revealing content.

Search, type/favourite filtering, and optional sorting happen after local decryption. The MVP loads all personal encrypted entries and targets small vaults; pagination and very large collections are documented limitations. An unreadable item produces an item error; never swallow it or erase it automatically.

## 5. Data models and indexes

Mongoose strict mode, timestamps, explicit serialization, and no returned credential/session hashes.

### User

| Field | Type / rule |
|---|---|
| _id | MongoDB ObjectId |
| email | normalized lowercase email, max 254, unique index |
| authSecretHash | encoded Argon2id hash, select:false |
| authSalt, vaultSalt | canonical base64, exactly 16 decoded bytes each |
| protocolVersion | integer 1 |
| kdfIterations | integer 600000 |
| verifier | encryptedData + iv, cryptoVersion=1; exact limits below |
| createdAt, updatedAt | server timestamps |

### Session

| Field | Type / rule |
|---|---|
| tokenHash | SHA-256 hex digest of random token, unique index, select:false |
| userId | indexed ObjectId reference |
| expiresAt | Date; TTL index expireAfterSeconds=0 |
| createdAt | Date |

TTL cleanup is asynchronous: every request must check expiresAt > now. A deleted user invalidates its sessions. No session token in response JSON.

### VaultItem

| Field | Type / rule |
|---|---|
| id | canonical lowercase UUID v4, global unique index |
| userId | ObjectId, required, assigned by session |
| cryptoVersion | integer 1 |
| encryptedData | base64 ciphertext; 17–65536 decoded bytes |
| iv | base64, exactly 12 decoded bytes |
| revision | integer, starts at 1, increments atomically |
| createdAt, updatedAt | server timestamps |

Index userId + updatedAt for listing. Duplicate UUID creates return 409; do not regenerate IDs while keeping ciphertext encrypted with old AAD. Update/delete queries always include userId. Never return other users' metadata. No plaintext entry columns. The API must validate the ciphertext envelope even though it cannot validate encrypted business fields; those are validated in the client before encryption and after decryption.

Verifier limits: exactly 12 decoded IV bytes and decoded ciphertext length matching the fixed marker UTF-8 byte count plus 16 tag bytes. A server cannot validate that it actually decrypts correctly. Shared schemas enforce canonical base64 through a decode/re-encode equality check; regex alone is insufficient.

## 6. API contract

JSON success shape: { data: ... }; error shape: { error: { code, message, fields? } }. Dates use ISO 8601. Reject unknown body keys and raw Mongo query operators. Parse UUID strings before querying. Use application/json and an approximately 128 KiB request-body limit, sufficient for the specified base64 envelope. Map oversize bodies to 413. Never return stack traces, internal database errors, credential hashes, or request bodies.

All listed endpoints use /api. Mutation bodies are strict. Authenticate before processing item data. Check Origin and JSON content type for all POST/PATCH/DELETE requests, including authentication requests. The production client is same-origin. No Origin is allowed only in controlled test/server tooling with the same documented CSRF header policy; simplest default is reject absent/untrusted Origin, with tests sending the expected Origin. Do not broadly disable the guard for tests.

| Method/path | Input | Success | Main failures |
|---|---|---|---|
| GET /health | none | 200 {status:"ok"} | liveness only; no secrets |
| GET /ready | none | 200 {database:"connected"} | 503 if MongoDB unavailable |
| POST /auth/params | {email} | 200 {authSalt,vaultSalt,protocolVersion,kdfIterations} | 400,404,429 |
| POST /auth/register | {email,authSecret,authSalt,vaultSalt,protocolVersion,kdfIterations,verifier} | 201 {user:{id,email}, vault:{vaultSalt,protocolVersion,kdfIterations,verifier}} + session cookie | 400,409,429 |
| POST /auth/login | {email,authSecret} | 200 same public user/vault shape + new session cookie | 400,401,429 |
| GET /auth/me | cookie | 200 same public user/vault shape | 401 |
| POST /auth/logout | {} + cookie | 204; revoke session, clear cookie | 403 for bad Origin; otherwise idempotent |
| GET /vault/items | cookie | 200 {items:[serialized encrypted items]} | 401,500/503 |
| GET /vault/items/:id | cookie | 200 {item} | 400,401,404 |
| POST /vault/items | envelope above | 201 {item}, revision=1 | 400,401,409,413 |
| PATCH /vault/items/:id | {encryptedData,iv,cryptoVersion,revision} | 200 {item}, revision +1 | 400,401,404,409,413 |
| DELETE /vault/items/:id | {revision} | 204 | 400,401,404,409 |

The POST /auth/params endpoint exposes salt parameters, not authentication. Returning 404 for an unknown email and duplicate-registration messages permits email enumeration; document it as a demo limitation, rate-limit it, and do not claim enumeration resistance.

Auth secret is exactly 32 decoded bytes. Never accept masterPassword/password as a server field. Normalize email once via a shared helper. Server login returns a generic 401 for bad email/secret, and performs a dummy Argon2 verification for unknown emails to reduce the obvious timing difference. This does not remove the explicit params endpoint limitation.

For PATCH/DELETE, filter by id + session user + expected revision. If no match, check existence only for the same user: return 409 for a stale own item, otherwise 404. No findById followed by an unchecked update. Return 404 for an item belonging to someone else.

## 7. Authentication, cookies, and request protection

Generate a 32-byte random session token on registration/login, store only SHA-256(token), and place the raw token in an HttpOnly cookie. A SHA-256 digest is suitable here because tokens have cryptographic entropy; it is not the password hashing algorithm.

Production cookie: __Host-sv_session, Secure, HttpOnly, SameSite=Strict, Path=/, no Domain. Local HTTP development: sv_session with Secure=false. Eight-hour expiry, no sliding refresh. Set the same attributes when clearing. Revoke a valid previous cookie's session when replacing it; do not expose stored hashes. Session lookup requires valid token syntax, a nonexpired DB record, and an existing user.

Use Helmet with an explicit production CSP compatible with the built app. No unsafe-eval. Do not add unsafe-inline scripts to silence errors. Return Cache-Control: no-store on all /api/auth and /api/vault responses. No third-party analytics or advertising scripts. Do not log query strings, raw request bodies, emails, credential fields, cookies, vault payloads, or Mongo URIs. Structured logs may include request ID, method, sanitized route pattern, status, and duration.

Use exact APP_ORIGIN validation on state-changing requests and require application/json; SameSite is an additional layer. Avoid development CORS by using the Vite proxy. If a reverse proxy is used, configure trust proxy for that known topology rather than trusting arbitrary forwarded headers.

Rate limits: registration 10/hour/IP; login and params share a budget of 30 attempts/15 minutes/IP; authenticated mutations 120/minute/session. Return 429 and Retry-After. These are demo defaults and configurable. A single-process in-memory limiter is acceptable, documented as unsuitable for multiple replicas. Tests inject short windows/configuration without disabling middleware.

## 8. Client API and error behaviour

One typed fetch wrapper handles relative API URLs, JSON, credentials, 204 without attempting JSON parsing, abort signals, and structured errors. Avoid a second query/cache library unless justified. Every protected 401 clears secrets and sends the user to login. No infinite retry of mutations. A 403 explains a request-origin configuration problem without leaking internals.

Only update local records after confirmed server success. Successful create/update responses supply the encrypted authoritative item; the browser authenticates/decrypts that item and updates its memory cache. Successful DELETE removes its confirmed item locally. These results do not depend on a second list fetch. Manual refresh remains available and preserves displayed records on failure. On a failed save keep the current unlocked draft and offer retry; if the vault locks, discard it. A revision conflict preserves the draft while unlocked and offers explicit reload/discard rather than an overwrite retry. Cancel stale fetch/decrypt work on navigation and lock. Do not insert server error messages as HTML.

For clipboard, use navigator.clipboard.writeText on an explicit user gesture. Announce failure honestly. Do not automatically read/overwrite the clipboard later: browser permissions and unrelated user copying make reliable auto-clear impossible to promise.

## 9. Configuration and reproducibility

Commit an example with placeholder values only:

```dotenv
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/securevault
APP_ORIGIN=http://localhost:5173
SESSION_TTL_HOURS=8
```

Do not expose any of these through VITE_ variables. The browser needs only relative /api URLs. Validate environment at startup, refuse a missing Mongo URI, fail startup if Mongo cannot connect, and handle later outages explicitly. Graceful shutdown closes the HTTP server and DB connection. Readiness reflects DB state.

Required root commands and meaning:

| Command | Required behaviour |
|---|---|
| npm ci | Install all workspaces from lockfile |
| npm run db:up | Start pinned local MongoDB container with a persistent named volume |
| npm run db:down | Stop MongoDB without deleting the named volume |
| npm run dev | Run client + server, clear local URLs |
| npm run lint | Check all source/test code |
| npm run typecheck | Check client, server, shared, and tests |
| npm test | Unit + component + MongoDB integration checks, no watch mode |
| npm run test:e2e | Playwright workflows against an isolated DB and app |
| npm run build | Build shared, client, and server in dependency order |
| npm start | Run production server serving built client and API |

Do not implement destructive db:reset as part of normal setup. Provide manual MongoDB and Atlas alternatives, using least-privilege DB credentials, without requiring users to purchase a service. Explain that Atlas network rules and credentials are their responsibility. Tests must refuse to run against a non-test database name; never drop the configured personal/dev database.

## 10. Test requirements and acceptance evidence

Use real MongoDB via local compose/CI service for integration tests. Unit tests can stub boundaries; an in-memory Map is not proof of MongoDB integration. Isolate test databases using an explicit *_test suffix and per-run identifiers. Clean only owned test data.

| ID | Test | Required assertion |
|---|---|---|
| T-01 | Content/envelope schemas | limits, invalid URL/base64/IV/UUID, extra owner field, bad versions rejected |
| T-02 | Browser crypto | round trip for both types, wrong password, modified tag/ciphertext/IV/AAD fail |
| T-03 | Key separation | different salts/roles yield different values; auth secret is not an AES key in use |
| T-04 | Generator | enabled classes covered, disabled classes absent, invalid settings rejected, crypto randomness used |
| T-05 | Registration/login | duplicate email, normalization, real hash storage, wrong credentials and session creation |
| T-06 | Sessions | missing/invalid/expired cookie rejected, logout revokes, cookie flags and no-store verified |
| T-07 | Mongo CRUD | create/read/update/delete, UUID uniqueness, atomic revision conflict, validation failures |
| T-08 | Ownership | two accounts, forged IDs/bodies; no cross-user read/update/delete or metadata leak |
| T-09 | HTTP protection | bad/missing Origin, wrong content type, rate limit and oversize bodies rejected |
| T-10 | UI behaviours | field errors, empty/no-match states, failure retry, clipboard failure, delete cancellation |
| T-11 | Lock lifecycle | idle/manual/reload/logout remove state, late async results ignored, cross-tab signal has no secrets |
| T-12 | E2E happy path | register, create password/note, search/filter, edit, reload/unlock, generate, delete, logout/login |
| T-13 | Storage/network privacy | unique synthetic secrets absent from request JSON and Mongo item records; public fields remain visible as documented |
| T-14 | Persistence | restart server against same Mongo volume; account and entry still work |
| T-15 | Degraded environment | DB disconnect/readiness and UI failures, unreadable item isolated |
| T-16 | Production smoke | built SPA routes reload, /api unknown path stays JSON 404, CSP permits app, secret storage scan |

Test hooks must not expose production secrets or bypass authentication. Assert visible behaviour and database state, not just implementation functions. A browser test should inspect localStorage/sessionStorage for synthetic secrets; inspect indexed storage/service-worker absence as appropriate. Secret absence in one observation is useful evidence, not a proof of all security properties.

CI: install with npm ci on Node 24, start MongoDB service with health check, lint, typecheck, tests, build, install Playwright Chromium, run E2E, and upload failure artifacts. Use demo-only credentials. Ensure test web-server environment uses isolated DB and matching APP_ORIGIN. No fabricated passing badges or test counts.

## 11. Migration/reuse review

Review existing components for next/link, next/navigation, next/image, server component assumptions, environment access, aliases, and localStorage persistence. Replace navigation with React Router, remove Next-specific APIs, and adapt imports. Reuse only components that compile and meet accessibility requirements.

Review existing crypto helpers for iteration count, key separation, correct byte slicing/base64, strict field parsing, and test coverage. Existing 100000-iteration accounts are incompatible with v1; do not silently reinterpret them. Old SHA-256(password+salt) code is not acceptable as a password-storage scheme. Replace old auth flow rather than merely swapping the database adapter.

Do not include the old mobile project, PWA/offline storage, screenshots showing unfinished features, duplicate contradictory setup docs, or claims copied from the old README. Document provenance in docs/REUSE-NOTES.md.

## 12. Required repository documentation

README: project name/description; features; technologies; architecture; setup/install; run instructions; actual screenshots or demonstration; AI development experience; 3–5 real Code0 tasks. Add tests, env variables, limitations, provenance, and demo account/reset instructions if applicable. Links must use correct relative paths. No real credentials or public shared vault containing sensitive data.

Additional required docs: PRD.md, TRD.md, API.md, SECURITY.md, TEST-REPORT.md, REQUIREMENTS-TRACEABILITY.md, CODE0-ACTIVITY-LOG.md, REUSE-NOTES.md, IMPLEMENTATION-WALKTHROUGH.md, SUBMISSION-CHECKLIST.md. Walkthrough explains each source file's role, important functions, data flow, encryption/auth boundaries, and the reasoning behind tests; do not pad it with boilerplate line-by-line repetition.

Record commands actually executed, results, test environment, manual observations, missing capabilities, and known limitations. Before completion replace or remove misleading old docs. Screenshots must come from the running application with synthetic data.

## 13. External/manual completion gates

The implementation agent can build and test source without installing Code0 inside the developer's editor. Installing an extension, signing in, obtaining a seat, performing real Code0 tasks, creating a public GitHub repo, deploying, and sending a submission each require actual tools/access or human action. Do not report those as done from a generated document.

Use Code0 during development at three to five meaningful checkpoints from the companion guide. Keep templates Pending until evidence exists. If access is blocked, continue independent implementation, report the exact blocker, and leave the AI requirement unfulfilled rather than inventing activity. Codex use outside Code0 does not by itself satisfy the named-extension requirement.

## 14. References checked 16 December 2026

Design decisions above are project requirements, not claims that a cited source recommends this entire protocol. OWASP's PBKDF2 and Argon2id parameter guidance informs defaults. Web Crypto documentation informs key and AES-GCM API usage. Review current official guidance during implementation.

- Assessment source: user-provided Frigga Cloud email.
- Existing repository: https://github.com/shivam2931120/SecureVault
- Password storage: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Web Crypto key derivation: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
- AES-GCM IV/AAD/tag: https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams
- Node release policy: https://nodejs.org/en/about/previous-releases
- Express 5: https://expressjs.com/en/guide/migrating-5/
- Code0 setup: https://www.frigga.cloud/docs/code0/install-and-connect
- Code0 Marketplace: https://marketplace.visualstudio.com/items?itemName=frigga.code0
- Zed extension model: https://zed.dev/docs/extensions/developing-extensions


## Hosting extension — Vercel (user-selected, 18 December 2026)

The user selected Vercel after initial implementation. Static React assets are served by Vercel and `/api/*` is routed to a single Express Node function on the same origin. The function reuses a bounded MongoDB pool. For that runtime, a fourth ephemeral RateLimitBucket collection (unique hashed key, hit counter, expiresAt TTL) provides atomic shared limits across instances. Standalone defaults remain unchanged. Missing cloud DB configuration yields explicit 503 readiness/API failures; no persistence fallback is introduced. Atlas credentials and successful live CRUD verification remain external gates.

## Code0 review follow-up — 18 December 2026

Vault calls carry an optional expected-account precondition (`X-Vault-User`) so the server can reject a shared-cookie account switch atomically during authentication. The session remains the sole authority. Authenticated polling checks public identity/parameter changes and locks stale state; unlock obtains fresh authenticated parameters. Interactive authentication sends only a lock event to other tabs.

Create drafts retain their UUID. Retransmission of an unchanged failed attempt reuses the exact ciphertext/IV, without a second encryption with the same IV. The API continues returning 409 for duplicate UUIDs; owner-scoped reconciliation confirms only the exact saved attempt. Changed content is never silently overwritten. Inputs expose associated registration validation errors.

The expanded browser fixture uses a separate test-only server with an isolated test database and active rate limiters sized for the many accounts sharing loopback (50 registrations/hour, 100 combined auth attempts/15 minutes). Production defaults remain 10/30/120, and dedicated API tests assert rejection with real middleware. No runtime environment option disables rate protection.

## Third CodeZero review — lifecycle and pending edits

API requests capture an authentication lifecycle counter. Lock/logout, authentication attempts and relevant unmounts invalidate older requests' expiry notifications; current protected 401s still clear secrets. Success/decryption and navigation additionally check vault generation and the originating form remains mounted/current. This includes abandoned login and recovery refresh flows.

Pending saves/recovery disable entry inputs and generator controls. Locked Auth explicitly focuses its password field; received lock signals show the same discard notice without rebroadcast. Clipboard contents, physical-memory erasure limits, already-sent writes and polling-based detection remain as documented.
