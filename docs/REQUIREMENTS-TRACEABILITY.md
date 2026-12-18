# Requirements traceability

Statuses apply to evidenced behavior, not assessment submission. Final test commands and limitations are recorded in TEST-REPORT.md. Current source/spec audit and approved changes are in [COMPLIANCE-AUDIT.md](COMPLIANCE-AUDIT.md). Code0 activity cannot be inferred from Codex use.

| ID | Requirement | Status | Implementation | Evidence |
|---|---|---|---|---|
| P-01 | Registration, normalization, confirmation and recovery notice | Verified | Auth.tsx; shared schemas; authRoutes.ts | API registration tests; E2E register |
| P-02 | Login/logout, session restoration and local unlock | Verified | Auth.tsx; VaultContext.tsx; auth.ts | API sessions; E2E; production restart smoke |
| P-03 | Server identity separate from local key | Verified | auth.ts; crypto.ts; VaultContext.tsx | Key separation test; reload-to-locked browser checks |
| P-04 | Password/note CRUD with atomic revisions | Verified | Entries.tsx; EntryForm.tsx; VaultContext.tsx; vaultRoutes.ts; models.ts | Real Mongo CRUD/ownership tests; E2E happy path |
| P-05 | Local search excluding passwords, type/favourite filters | Verified | Entries.tsx | E2E password search exclusion, note filter and favourites |
| P-06 | Cryptographic generator with explicit copy/insert/save | Verified | generator.ts; Generator.tsx; EntryForm | Generator property tests; RTL explicit insertion; E2E generator |
| P-07 | Manual/idle/cross-tab lock and late-result cleanup | Verified | VaultContext.tsx; App.tsx | E2E idle, cross-tab, delayed refresh and draft cleanup |
| P-08 | Mask/reveal, honest clipboard success/failure | Verified | Entries.tsx; Generator.tsx | E2E reveal/clipboard denial; resolved writes alone produce success in source |
| P-09 | Auth, ownership, validation, errors and MongoDB | Verified | server/src; shared schemas | API suite with actual MongoDB; rate/body/origin/ownership checks |
| P-10 | Responsive, accessible states and controls | Verified | styles.css; client features | Desktop/mobile captures; modal focus/dismissal/save; E2E failures/unreadable items, axe WCAG2 A/AA scans and keyboard Enter activation |
| P-11 | Tests, CI, documentation and actual Code0 evidence | Verified | tests; .github; docs | CI/local checks and three actual Code0 activities with user verification; submission is a separate gate |
| P-12 | Optional count summary; sorting deferred | Implemented | EntryList | Count visible; title/date sort not implemented |
| P-13 | Optional themes/animation | Deferred | — | Deferred; static restrained interface |

## Assessment contract

| Requirement | Status | Evidence / remaining work |
|---|---|---|
| Real MERN workflow | Implemented | React → Express/Node → actual MongoDB, browser encryption |
| Maintainable architecture | Implemented | Shared strict types, auth/vault routers, small client modules, formatted source |
| All nine README topics | Verified | README includes actual three-activity assistance/verification/outcome table and evidence links |
| Automated/manual demonstration | Implemented | Test commands and actual synthetic screenshots |
| Public GitHub repository | Verified | https://github.com/shivam2931120/securevault-mern — PUBLIC metadata and anonymous HTTP 200 |
| Actual successful CI | Verified | GitHub Actions run 50160521581 on a6e5f8d passed install, lint, types, 21 tests, build, 16 E2E scenarios and production smoke |
| 3–5 actual Code0 activities | Verified | Three actual reviews and user-executed verification supplied; see CODE0-ACTIVITY-LOG and evidence records |
| Independent understanding | Blocked | Walkthrough/reference answers prepared; Shivam must review and explain |
| Live deployment | Verified | https://securevault-mern.vercel.app — Atlas readiness 200, real browser password/note CRUD, reload/unlock, login/logout and encrypted Atlas record inspection passed |
| Submission before receipt +72 hours | Blocked | Receipt timestamp and submission destination not supplied; no email sent |

## Test coverage map

| ID | Evidence |
|---|---|
| T-01 | tests/crypto.test.ts — strict content/envelope inputs, deduplicated tag limits, sizes, URL/UUID/base64, owner injection |
| T-02 | tests/crypto.test.ts — password/note round trips, wrong password and tag/IV/AAD tampering; stored-response regression |
| T-03 | tests/crypto.test.ts — separate salts/roles and nonextractable AES key |
| T-04 | tests/crypto.test.ts — class coverage, exclusions, lengths, invalid settings |
| T-05 | tests/api.test.ts — normalized account, duplicate email, real Argon2id hash, wrong login |
| T-06 | tests/api.test.ts — absent/invalid/expired/deleted-user sessions, replacement/logout, cookie flags and no-store |
| T-07 | tests/api.test.ts — actual Mongo CRUD, duplicate UUID, concurrent revision conflict |
| T-08 | tests/api.test.ts — two users' read/update/delete attacks, owner injection, no metadata leak |
| T-09 | tests/api.test.ts — Origin/content type/body size/registration/auth/mutation limits |
| T-10 | tests/ui.test.tsx + E2E — empty/no match, failed-save retry/draft, conflict, clipboard denial, delete cancellation |
| T-11 | E2E — manual/idle/reload/cross-tab, late refresh, draft/generator cleanup |
| T-12 | E2E — register, both item types, edit, search/filter, generator, lock/reload/unlock, delete, logout/login |
| T-13 | E2E — synthetic secrets absent from observed API payloads/Mongo records/browser storage |
| T-14 | scripts/smoke.mjs — actual production API process stop/start against same MongoDB volume |
| T-15 | API disconnect/readiness; E2E failed save and unreadable item isolation |
| T-16 | scripts/smoke.mjs — built HTTPS SPA/deep route, API JSON 404, CSP and secure cookie; E2E storage observations |
