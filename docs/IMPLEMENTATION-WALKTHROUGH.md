# Understanding the implementation

## Source map

| File | Responsibility and reason |
|---|---|
| client/src/main.tsx | Mount React, browser routing, provider and styles. No persisted state. |
| client/src/app/App.tsx | Select boot/login/locked/unlocked layouts; navigation and required routes. Sensitive pages unmount on lock. |
| client/src/app/VaultContext.tsx | Memory-only key and decrypted cache; session restore, decrypt/load, generation-aware lock, idle deadlines and cross-tab events. |
| client/src/features/Auth.tsx | Registration/login/local unlock forms; preserve exact password, clear fields after processing, explain recovery. |
| client/src/features/Entries.tsx | List/search/type/favourite filters, detail/reveal/delete and modal trigger. |
| client/src/features/EntryForm.tsx | Shared validated create/edit forms, encrypted mutations and conflict recovery. |
| client/src/features/NewEntryDialog.tsx | Native modal, persistent actions, focus lifecycle and safe dismissal. |
| client/src/features/Generator.tsx | Local generator controls and explicit copy/insert feedback. |
| client/src/lib/crypto.ts | Protocol v1 derivation, verifier, AES-GCM envelopes and plaintext schema validation. |
| client/src/lib/generator.ts | Crypto randomness, byte rejection sampling and complete-candidate rejection for unbiased class coverage. |
| client/src/lib/api.ts | Relative fetch with cookie credentials, JSON/204, abort support, structured errors and protected 401 cleanup. |
| client/src/styles.css | Terminal CLI responsive layout, labels, focus and reduced-motion behavior. |
| client/vite.config.ts | React build and local /api proxy; no browser DB configuration. |
| packages/shared/src/index.ts | Strict Zod contracts: email, password policy, content union, canonical base64, UUID, envelopes, revisions and auth inputs. |
| server/src/index.ts | Validate environment, connect MongoDB and indexes before listening, gracefully close server and DB. |
| server/src/config/env.ts | Required URI/origin and runtime settings; production HTTPS requirement. |
| server/src/app.ts | HTTP middleware/routes, validation and centralized safe errors; serves the production SPA after JSON API 404 handling. |
| server/src/modules/models.ts | Strict Mongoose User, Session and VaultItem schemas, uniqueness/TTL/owner indexes and explicit item serialization. |
| server/src/modules/authRoutes.ts | Auth controllers, strict parsing, rate limits and session responses. |
| server/src/modules/vaultRoutes.ts | Owner-scoped encrypted CRUD controllers and atomic revision workflows. |
| server/src/modules/auth.ts | Argon2id credentials, dummy verification, opaque session issuance/replacement, cookies, session ownership middleware and public user serialization. |
| api/index.ts | Vercel Node entry without a port listener; config/DB failures yield sanitized 503, connection reuse and shared limits protect warm instances. |
| server/src/lib/database.ts | Share connection/index initialization and a bounded pool across warm concurrent requests. |
| server/src/middleware/mongoRateLimitStore.ts | Atomic Mongo counters with unique hashed keys and TTL expiry for cross-instance Vercel limits. |
| scripts/deploy-vercel.mjs | Read the ignored Atlas URI, check connectivity, add it to sensitive Vercel env through stdin, deploy and verify readiness. |
| tests/vercel.test.ts | Real MongoDB checks of the listener-free function, cookies, origin guards and missing-config failure. |
| server/src/lib/errors.ts | Small HTTP error type carrying only safe public status/code/message. |
| tests/config.test.ts | Startup configuration rejection and narrow proxy trust defaults. |
| tests/crypto.test.ts | Real KDF/encryption, tamper/AAD/IV failure, schemas and generator properties. |
| tests/api.test.ts | Supertest with actual isolated MongoDB: sessions, ownership, revisions, request protections and outages. |
| tests/ui.test.tsx | RTL controls, explicit insertion, clipboard denial and 204/network failure behavior. |
| tests/e2e/vault.spec.ts | Real browser workflows, late refresh lock, cross-tab/idle/draft cleanup, unreadable isolation and privacy observations. |
| scripts/smoke.mjs | Built production service, temporary local HTTPS, secure cookies, actual API restart persistence and deep-route smoke. |
| Dockerfile / compose files / Caddyfile | Reproducible local database and optional HTTPS container deployment with persistent volumes. |
| .github/workflows/ci.yml | Fresh-install lint/types/tests/build/browser/production smoke with MongoDB. A workflow file is not evidence of a passing run. |

## Registration, login and unlock

Registration generates independent authSalt and vaultSalt in the browser. PBKDF2 derives an authentication credential from the first and a nonextractable AES key from the second. The server Argon2id-hashes the received credential; it cannot use that hash to decrypt the vault. Independent salts keep the two derived roles separate. The encrypted marker checks the browser key locally. Login verifies the credential on the server and establishes an opaque cookie session, then the browser separately derives/verifies its vault key. Reload restores only the server session and leaves the key absent. Unlock derives only the local key and verifies the marker before decrypting fetched ciphertext.

## One entry from form to database and back

1. EntryForm builds the discriminated password/note content and parses it with contentSchema. Password whitespace is preserved; designated titles/tags trim.
2. The browser creates a UUID, serializes content, creates a fresh IV, and encrypts with AES-GCM using the UUID in AAD.
3. api sends only envelope metadata/ciphertext. Express enforces Origin, JSON, body size, session, rate limit and schema.
4. The authenticated user ID is added by the server; caller owner fields fail validation. Mongoose writes ciphertext and revision 1.
5. The confirmed mutation response is authenticated/decrypted and added to the memory cache without a second list request. Initial load and manual refresh retrieve/decrypt the owner's list; corrupt entries become individual unreadable records.
6. React displays the decrypted title and safe fields. Searches remain local and intentionally exclude password values.

The server can authorize opaque ciphertext because ownership is independent metadata established by the session. Encryption never replaces authorization. Updates match UUID + authenticated user + expected revision atomically and increment revision. Concurrent stale saves receive 409; a different user's UUID receives 404. The UI preserves an unlocked draft on failure and offers explicit reload/discard.

## Lifecycle and important tradeoffs

The HttpOnly cookie reduces JavaScript token exposure. Exact Origin and JSON checks address mutation requests, alongside SameSite. A SHA-256 digest is sufficient for a random token; human-password-derived credentials need Argon2id. TTL cleanup alone cannot enforce expiry, so session queries also check expiresAt.

A fresh IV is necessary for AES-GCM safety. AAD binds ciphertext to its UUID so swapping encrypted values between entries fails authentication. The verifier uses a distinct AAD domain. Password loss has no recovery route.

Lock increments generation, drops the key/cache and unmounts sensitive screens. A refresh/decryption started under generation N may only publish if generation still equals N. Local UI promises finish against unmounted state without repopulating the provider. Idle checks use wall-clock elapsed time on timers, focus, visibility, and input, rather than counting timer ticks. Cross-tab messages contain only lock/logout names and never transfer keys. JavaScript memory cannot be guaranteed physically erased.

## Running and interpreting tests

Start MongoDB, then run npm run lint, npm run typecheck, npm test, npm run build, npm run test:e2e, npm run smoke. Install Chromium first. See TEST-REPORT for actual outcomes. API tests refuse non-test database names and operate on actual Mongoose collections. A 404 ownership assertion also verifies that the owner can still retrieve its unmodified record. Concurrent update tests require exactly one success and one conflict. Browser tests inspect API payloads/database records and browser storage using synthetic markers; observations do not prove every security property.

## Reference answers for source review

These answers support personal review; they are not evidence that Shivam has independently demonstrated understanding.

- **Why two salts?** Authentication and encryption are independent derivations; the transmitted login secret is never used as the AES key.
- **What does the server know?** Email, salts, credential hash, session/owner metadata, UUIDs, sizes, ciphertext, IVs, revisions, timestamps; not intended plaintext or master passwords.
- **Why ownership if encrypted?** Attackers could otherwise read, replace or delete other users' encrypted data.
- **What breaks on UUID swapping?** The AES-GCM AAD authentication, because the UUID is bound into the tag.
- **How do revisions prevent overwrite?** Only a matching current revision may update/delete atomically.
- **Can a reload unlock?** No. Cookies restore server identity, while the key exists only in memory and is lost on reload.
- **Why doesn't late refresh restore secrets?** The generation captured before the request no longer matches after lock.
- **Why no clipboard auto-clear promise?** Permissions and subsequent user copying make reliable clearing unsafe to guarantee.
- **What did Code0 contribute?** Three actual read-only reviews identified account/key mismatch and lost-create recovery issues, weaker model validation, and lock/modal async and focus gaps. Codex implemented the follow-up changes outside Code0; automated checks and Shivam's own terminal runs verified them. See [the activity log](CODE0-ACTIVITY-LOG.md).
- **Why can an old 401 no longer close a new vault?** Each request captures the API lifecycle counter. Authentication, locking and relevant cleanup invalidate it; only a protected 401 from the current lifecycle can dispatch session expiry. Vault generation and mounted-form checks separately guard data publication and navigation.
- **Why disable fields during Save?** Encryption captures one draft. Disabling fields and generator controls until completion prevents later edits from being silently discarded when that captured save succeeds and closes the form.
- **What happens if creation commits but its response is lost?** An unchanged retry retains its UUID and encrypted envelope. After POST returns 409, an owner-scoped GET must match IV, ciphertext and version exactly before local decryption/acceptance. This recovery state lasts only while the form remains mounted.
- **What remains insecure?** Compromised JavaScript/browser, weak-password offline guessing, credential/session replay, enumeration and standalone single-process rate limits (Vercel uses shared counters); see SECURITY.

Entry creation uses `NewEntryDialog.tsx` and the shared `EntryForm.tsx`; `Entries.tsx` keeps list filters mounted beneath the dialog. Native showModal provides background isolation, with initial title focus and opener restoration. The legacy `/vault/new` URL redirects to the list; editing retains its existing route.

## Follow-up from the actual CodeZero review

`api.ts` transports an expected-user precondition for vault calls. `authenticate` compares it against the session owner to prevent a tab from saving with A's key under B's newly replaced cookie. `VaultContext` refetches unlock parameters and compares public identities/parameters during polling, including while locked. New authentication broadcasts only `lock` to other tabs.

`EntryForm` retains a draft UUID and encrypted attempt. If the first create committed but its response was lost, retry receives duplicate 409, retrieves the owner-scoped saved item and confirms exact ciphertext/IV/version before accepting it. A changed retry never overwrites the previous item. Auth errors are connected to their inputs through accessible descriptions.

`tests/e2e/server.ts` is a test-only listener with an isolated database guard and real rate middleware. Its fixture-sized registration/auth budgets support multiple scenarios sharing loopback. Production startup does not import it. API tests independently verify configured rate rejections.

The second actual CodeZero review identified the difference between route Zod validation and basic Mongoose field definitions. VaultItem now reuses envelope/revision rules in document validators, and a direct-model integration test verifies rejected creates/validated updates preserve persisted data. Mongoose casts before validation and query validation must be enabled; the stricter raw API parser and owner/revision workflow remain necessary. No decryption is added to the server, and create-retry state remains memory-only.

The third CodeZero review extended cancellation beyond successful data loads. api.ts now captures a lifecycle counter so an old protected 401 cannot expire a later authenticated state. Auth and vault open/load check whether the originating form is still current; recovery/detail continuations check mounted state and generation before navigation/status updates. Native disabled fieldsets prevent edits after Save captures a draft. Locked Auth focuses its password field, and peer lock messages display the same cleanup notice. tests/ui.test.tsx and browser scenarios exercise these behaviors rather than assuming success guards cover error paths.
