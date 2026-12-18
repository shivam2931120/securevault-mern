# Executed verification

Date: 18 December 2026 (Asia/Kolkata). Linux workstation; Node 24.24.0; MongoDB 8.0.16 via Docker with persistent named volume; final browser run used Playwright Chromium 160. Earlier debugging runs also used installed Brave 159. Production KDF settings remained 600,000 PBKDF2 iterations in browser acceptance; Argon2id remained 19,456 KiB / 2 / 1.

## Initial implementation results

| Actual command/check | Result |
|---|---|
| npm ci | Passed, fresh lockfile reinstall; 487 packages audited |
| npm run lint | Passed |
| npm run typecheck | Passed, strict client/server/shared/TypeScript tests |
| npm test | 17 passed in 4 files, including real MongoDB API tests; 11.70 seconds on the final local rerun |
| npm run build | Passed; built React assets plus server/shared JavaScript |
| npm run test:e2e | 5 passed, 28.5 seconds on the final local rerun; production KDF settings |
| npm run smoke | Passed: real production Node process, local HTTPS proxy/certificate, deep SPA route, CSP, secure cookie, actual API process restart, persisted account/item, locked restore/unlock and logout |
| npm run db:down / npm run db:up | Passed, existing named volume preserved |
| npm start | Passed with production environment overrides; readiness and deep route checked |
| npm run dev | Passed, proxy readiness 200; advertised localhost origin matches APP_ORIGIN |
| npm audit | 0 known vulnerabilities at execution time |
| Docker build | Passed; non-root runtime image securevault-mern:local |
| Docker runtime | Readiness 200, deep SPA route 200 HTML, unknown API 404 JSON |
| Production compose config | Validated; isolated compose app authenticated to initialized MongoDB using readWrite application credentials |
| UI evidence checker | Passed structural evidence check; screenshots independently viewed |

A fresh-install rehearsal ran npm ci → lint → typecheck → tests → build → E2E → smoke → audit in sequence. After selector and per-run test-isolation changes, lint, typecheck, all 17 tests, all 5 E2E scenarios, and production smoke were rerun successfully. The corrected happy path also passed three consecutive runs. Initial failures were fixed; written tests alone are not counted as passes. Build emits harmless upstream Zod Rollup annotation warnings; no browser runtime/CSP error was observed in production smoke. npm emits install-script review notices for Argon2/esbuild; the actual native/hash and build paths executed successfully.

## Observed behaviors

- API tests use actual MongoDB collections, not a Map. API, E2E and smoke databases now include per-run identifiers and a _test suffix. Explicit API/E2E URI overrides refuse names outside the SecureVault test namespace. Cleanup refuses non-test database names. Personal `securevault` is never dropped or reset.
- Two-user attacks return 404 for read/update/delete and reveal no foreign item metadata. Caller ownership fields fail validation. Concurrent updates produce one 200 and one 409. Stale deletion also conflicts.
- Password/note encryption round trips; wrong keys, altered tags/IVs and mismatched UUID AAD fail. Distinct derivations, nonextractable key and fresh IV assertions pass. Stored-response metadata regression is covered.
- Browser workflows register, create both types, generate/insert/save, reveal/hide, test clipboard denial, edit, search excluding password values, filter type/favourites, cancel/accept deletion, reload/unlock and logout/login.
- Failed save retains an unlocked draft and can retry. Conflict retains draft and offers reload/discard. An unreadable entry is isolated from healthy entries.
- Manual/idle/reload/cross-tab lock, delayed-refresh generation protection, draft/generator cleanup, session-expiry cleanup and failed logout/retry pass. Fake time is used only for lifecycle timers, not cheaper KDF settings.
- Unique synthetic master/password/note markers are absent from observed item request JSON, Mongo item documents and browser persistent storage. IndexedDB database list is empty; no service worker is registered. Finite observations are not a general security proof.
- Axe WCAG2 A/AA scans pass on tested empty and populated desktop vault states. Keyboard Enter activates entry creation. Native browser confirm handles deletion focus/cancellation. Mobile DOM width and visual captures fit 360px. This is not a comprehensive manual screen-reader audit.
- Real screenshots: screenshots/vault-desktop.png (1440x900), vault-mobile.png (360x800), login-desktop.png (1440x900). All accounts/data are synthetic.
- Production smoke stops/restarts the actual API child process against the same MongoDB database/volume. It verifies that both account session and encrypted item survive; reloaded content remains locked until local derivation.
- Later Mongo disconnect yields 503 readiness/API responses; reconnect recovers existing records. Startup fails on missing config/connection rather than using mocks.
- Docker production initialization was tested in a separate compose project. Test containers/network were removed with down without -v; test volume retained. The development volume was preserved throughout.

## Debugging history

Browser tests caught strict envelope validation rejecting legitimate revision/timestamp response metadata; decryption now validates only the envelope fields and a stored-response regression assertion was added. Axe found secondary text below contrast requirements; colors were corrected and scans rerun. A test expected an empty generator output element after lock, but correct behavior removes it; the assertion now checks absence. The expiry timer test initially installed its fake clock after timers existed; installing before the workflow verified the real cleanup path. No production protection was weakened to satisfy tests. Dependency audit led to patched versions including Mongoose 9.13.6.

## External evidence and limits

GitHub publication and hosted CI status are recorded after remote execution below; until recorded, no successful CI claim is made. At that initial stage no remote host/domain had been provided. A Vercel deployment now exists; see the Vercel section below for its database-pending status. Local self-signed HTTPS is test infrastructure only. Code0 activity, independent human explain-back, deadline/receipt timestamp, submission destination and submission are pending. See CODE0-ACTIVITY-LOG.md and SUBMISSION-CHECKLIST.md.


## Additional measurements and remote checks

On this workstation, single synthetic benchmark samples were Argon2id **64 ms**, browser PBKDF2 authentication derivation **293 ms**, and vault-key derivation **256 ms**. These are observations under current load, not portable performance guarantees or a reason to lower the specified parameters.

Public repository: https://github.com/shivam2931120/securevault-mern (PUBLIC metadata and anonymous HTTP 200 verified). Initial hosted runs passed install/lint/types/API tests/build but exposed a browser locator race: a partial Entry type label matched the previous page's filter before navigation committed. The test now selects the form by its exact accessible combobox name, which also avoids wrapped-label option text. No timeout sleeps or weakened application guards were added. The corrected source passed hosted CI: https://github.com/shivam2931120/securevault-mern/actions/runs/50133114069 (commit 8a32d47), including all 17 unit/component/API tests, all 5 E2E scenarios and the production HTTPS restart smoke. Subsequent test-isolation changes passed the complete local suite and trigger a fresh hosted verification on push.


Final hosted verification: [https://github.com/shivam2931120/securevault-mern/actions/runs/50133637447](https://github.com/shivam2931120/securevault-mern/actions/runs/50133637447) **passed** on commit `3e6f619`, including per-run database isolation, npm ci, lint, typecheck, all 17 tests, build, all 5 E2E scenarios, and production HTTPS restart smoke. The final evidence-only documentation commit skips repeating CI; application and test source are unchanged from that verified commit.


## Terminal UI update

Applied the user-supplied terminal design to client presentation only: self-hosted JetBrains Mono, dark green/amber tokens, square panes and controls, subtle scanlines, one reduced-motion-aware cursor, and shorter copy. Lint/typecheck passed; all 5 existing E2E scenarios passed after the change, alongside production build and HTTPS smoke. Additional desktop/mobile login axe, width, keyboard focus and font-loading checks passed. Updated screenshots were visually inspected at 1440x900 and 360x800. The terminal UI has since been deployed to Vercel; its live desktop/mobile layout and axe checks pass. Database-dependent live workflows remain pending Atlas setup.


## Vercel deployment adaptation

19 unit/component/API tests pass, including new shared Mongo rate-limit concurrency/expiry tests across independent app instances and a listener-free function test with actual MongoDB, production cookies, origin rejection and missing-configuration 503. Lint/typecheck, all 5 E2E scenarios, production build and HTTPS restart smoke pass. Vercel built and deployed the terminal UI/Node function. Public root/login/deep SPA routes and self-hosted fonts return 200 with CSP; `/api/health` returns JSON 200; `/api/ready` returns explicit JSON 503 because Atlas credentials have not been supplied. No live registration/CRUD claim is made. Production origin and proxy trust env settings are configured. The deployment helper correctly refuses to publish a database secret when the required private file is missing.

Vercel GitHub linking was rejected with a repository write/admin permission message. Direct CLI deployment succeeds; automatic GitHub deployment remains pending access configuration. See VERCEL-ATLAS.md.


Hosted follow-up: [GitHub Actions run 50138417423](https://github.com/shivam2931120/securevault-mern/actions/runs/50138417423) passed on source commit `e179c3c`: npm ci, lint, typecheck, 19 tests, build, 5 E2E scenarios, and HTTPS production smoke. Vercel deployment `dpl_JAcigUxP5URFuQUFRSchEhEq5zxd` is Ready at https://securevault-mern.vercel.app and uses Node.js 24.x, confirmed through deployment metadata. Atlas connection/real live CRUD remain pending; readiness 503 is intentional and verified.


## Atlas activation — live verification, 18 December 2026

After the user completed network access setup, Atlas connectivity passed. The helper stored MONGODB_URI as a sensitive Vercel production variable and deployed release `dpl_C7RuzNvG66crk57MJW1pZ2uxWwjT` to https://securevault-mern.vercel.app. API readiness now returns 200 with database connected.

A real HTTPS browser workflow passed registration, generator/explicit insertion, password/note creation, password reveal/masking, note edit with revision increment, reload-to-locked/local unlock with persisted content, confirmed deletion, logout revocation and subsequent login. The __Host session cookie was Secure/HttpOnly/SameSite=Strict, and its token matched only a SHA-256 hash in Atlas. Actual Atlas vault documents and captured item request payloads did not contain the synthetic master password, entry password, titles or note text. The test deleted its entries through the API; its synthetic user/session records were then removed with exact owner queries. No personal accounts or data were removed.

An initial live automation attempt stopped on an exact wrapped-label lookup for a prefilled note textarea, before sending PATCH. It was rerun using the textbox accessible role and completed. The interrupted run’s single synthetic account and its records were also cleaned up. No application protection was bypassed.

Both private credential files are mode 600 and excluded from Git, Vercel uploads and Docker build contexts. Credential values were not logged. Automatic Vercel GitHub linking and actual Code0 activity remain separate pending human gates; the live application deployment is verified.

## Add-entry modal update

Lint/typecheck, 19 unit/component/API tests, all 6 browser scenarios, production build and HTTPS restart smoke pass. Entry creation remains on `/vault`, closes after successful save, and retains failed drafts. Cancel/Escape discard without POST, restore opener focus and preserve list search. The modal passes axe WCAG2 A/AA and inspected 1440x900 / 360x800 screenshots; Save/Cancel stay visible while the body scrolls. Cross-tab/idle locking clears modal drafts. Legacy `/vault/new` redirects to `/vault`.

The modal update is deployed as `dpl_6MzXbgrvkWJimmKTNRdMnCjY7eaW` at https://securevault-mern.vercel.app. A synthetic live account verified modal save, Cancel/Escape dismissal, unchanged `/vault` URL and the saved list row; health/readiness return 200. Only that test account and its owned records were removed afterward. The first live automation completed the UI assertions but used an invalid relative health-check URL; the corrected run passed end to end.

[Hosted CI run 50145447665](https://github.com/shivam2931120/securevault-mern/actions/runs/50145447665) passed on `f87e447`: lint/typecheck, 19 tests, build, 6 browser scenarios and production smoke.

## Assignment/PRD/TRD audit follow-up

Reviewed all four original inputs and current source; approved user changes are recorded in COMPLIANCE-AUDIT and incorporated into docs/PRD and docs/TRD. Fixed tag counting after deduplication and removed the redundant list fetch after confirmed create/update/delete. Mutation responses are authenticated/decrypted into the memory cache with lock-generation checks. A new browser scenario blocks subsequent list reads and verifies create/edit/delete still complete, manual refresh failure preserves the record, and only one create is sent.

Local results: 19 unit/component/API tests pass, all 7 browser scenarios pass (51.3 seconds), production build and HTTPS process-restart smoke pass. The new scenario initially timed out on a wrapped-select exact-label test lookup; switching to its accessible combobox role matched the existing test convention and the full suite passed. No application validation was weakened. Original input documents remain preserved; active documentation links are checked separately.

Audit source commit `72ba3f1` passed [GitHub Actions run 50147197884](https://github.com/shivam2931120/securevault-mern/actions/runs/50147197884): lint/types, 19 tests, build, all 7 browser scenarios and production smoke. Vercel release `dpl_D6nWou3DK12Xze118dZd9VxUSA4z` is Ready. A fresh synthetic live account passed modal save/cancel/Escape, unchanged /vault URL, saved row and health/readiness 200; only the test account and its owned records were cleaned.

## Actual CodeZero review follow-up

Shivam supplied one actual CodeZero source review; its prompt, findings and provenance are recorded in code0-evidence/01-architecture-review.md. Independent Codex inspection confirmed four gaps and implemented fixes: stale account/key pairing after shared-cookie changes, lost-create-response retry duplication, cached unlock parameters and registration field-error associations. The persistence concern was corrected: scripts/smoke.mjs really stops/restarts the built API process, rather than merely reconnecting Mongoose.

Verification: lint/typecheck pass; 19 unit/component/API tests pass (including an expected-account mismatch write); all 11 browser scenarios pass (1.0 minute). New scenarios replace a shared cookie without a broadcast before saving, change the authenticated account before local unlock, commit POST then abort its response before retry, and assert accessible field descriptions for mismatching passwords. Build and HTTPS production process-restart smoke pass. Active documentation links resolve.

The first expanded browser run reached the real 10/hour/IP registration limit because its scenarios create multiple accounts on loopback. A separate test-only startup now requires NODE_ENV=test and an isolated *_test database, and injects active fixture-sized registration/auth budgets. Production defaults were not changed; API tests continue checking rate rejection. The full expanded suite then passed. No crypto parameters or ownership/Origin guards were weakened. CodeZero itself ran no tests; these results are independent Codex follow-up, not Shivam's personal execution evidence.

Follow-up source commit: `31ef6a5`. Vercel release `dpl_B7VmwZSBByRv5Qn6hfRbsJ7SnqSV` is Ready at https://securevault-mern.vercel.app. A fresh synthetic account verified live rejection of a stale X-Vault-User write (401 SESSION_CHANGED), normal modal save, Cancel/Escape, unchanged /vault URL, saved row and API health/readiness 200. Cleanup removed only that exact test account and its owned records.

[GitHub Actions run 50150942158](https://github.com/shivam2931120/securevault-mern/actions/runs/50150942158) passed on source commit `31ef6a5`: installation, lint/typecheck, 19 tests, build, all 11 browser scenarios and production restart smoke.

## User verification and Vercel initialization warning

Shivam supplied VS Code terminal screenshots of his independent run: npm test passed 19 tests in 5 files (9.44 seconds); npm run test:e2e passed all 11 scenarios (44.1 seconds). Both are user-executed evidence for Code0 activity 1, distinct from Codex’s earlier runs. The screenshots also exposed ERR_ERL_CREATED_IN_REQUEST_HANDLER diagnostics while the function test passed.

Root cause: the warm function cached Express but constructed it during its first request. The function now creates Express/limiters once at instance initialization through createHandler; MongoDB connection reuse and shared counters remain. Invalid configuration is captured at initialization, leaving health available and readiness returning sanitized 503. Function tests construct configured/unconfigured instances before request processing, and assert no unexpected console errors. This follows the library’s [initialization guidance](https://express-rate-limit.mintlify.app/reference/error-codes#err-erl-created-in-request-handler), without disabling validation or rate limiting.

After the fix, lint/typecheck, all 19 tests and production build passed; no rate-limiter diagnostic was emitted. Existing upstream Zod build annotations remain unrelated harmless build warnings. User-generated screenshot changes from his own browser run were preserved.

Vercel deployment `dpl_9Sta7a4DWxSfYA59qYEj7NiyPtgs` is Ready after the initialization change. Live checks returned health/readiness 200, unauthenticated me 401, unknown API JSON 404 and untrusted Origin 403. No personal account or vault data was read.

[GitHub Actions run 50152653703](https://github.com/shivam2931120/securevault-mern/actions/runs/50152653703) passed on `b138988`: lint/typecheck, 19 tests, build, all 11 browser scenarios and production restart smoke.

## CodeZero activity 2 — model validation follow-up

Shivam supplied a second actual CodeZero source review, recorded in code0-evidence/02-mongo-crud-review.md. The review confirmed owner-scoped CRUD, unique indexes, atomic revisions and exact lost-create reconciliation. It correctly identified weaker VaultItem document validation behind the already-strict API boundary. Codex added shared-rule field validators, without changing the public API or claiming raw Mongo writes are validated.

A new actual MongoDB integration test creates one valid document, rejects malformed/uppercase UUIDs, unsupported version, invalid/under/oversize ciphertext, wrong IV size, zero/negative/fractional revisions, and an invalid validated update. It verifies exactly one stored item remains and its IV is unchanged. This tests a direct-model writer rather than merely repeating API schema checks. Model casting and query-validator caveats are documented; memory-only retry lifetime and inability to validate encrypted plaintext remain intentional limits.

Codex follow-up results: lint/typecheck pass, 20 tests pass in 5 files (14.19 seconds), production build passes. CodeZero ran no tests; Shivam's verification of this new regression remains Pending. His earlier 19-test/11-browser screenshots remain the evidence for activity 1. User-generated screenshot changes were preserved.

Follow-up source commit `914fa5d` passed [GitHub Actions run 50154249798](https://github.com/shivam2931120/securevault-mern/actions/runs/50154249798): lint/typecheck, all 20 tests, build, all 11 browser scenarios and production restart smoke. A focused Codex rerun of `npm test -- tests/api.test.ts` passed all 9 API/Mongo tests (4.49 seconds). Active documentation links resolve. Vercel deployment `dpl_7unesvmmpS82mHjS9ULbaRZmFTDF` is Ready; live health/readiness return 200 and unauthenticated me returns 401.

## User verification of CodeZero activity 2

Shivam supplied a VS Code terminal screenshot of `npm test -- tests/api.test.ts`: one file / 9 tests passed, duration 5.55 seconds. The direct-model validation test is visibly included and passed. This is user-executed verification for activity 2, separate from Codex’s earlier execution. The screenshot also shows that exporting the existing Node 24 toolchain path resolved npm lookup in the new terminal; no apt npm installation is required for the project.

## CodeZero activity 3 — lifecycle, pending saves and focus

Shivam supplied a third actual source review; provenance and accepted/intentional points are recorded in code0-evidence/03-lock-ux-review.md. Codex confirmed and fixed stale protected-401 notifications, editing after a save snapshot, unlock focus, recovery continuations after lock/navigation, and missing peer-lock explanations. Independent follow-up also guarded an abandoned login before key publication/navigation.

Requests capture an authentication lifecycle counter. Lock/logout, authentication attempts and relevant unmounts invalidate older expiry notifications; current protected 401s still expire the session. Data publication and continuations additionally check vault generation and the originating form's mounted/current state. Native disabled fieldsets block entry/generator edits while saving or recovering. Locked Auth explicitly focuses its password input, and peer/local lock messages share the discard notice.

New regressions: component test proves stale 401s reject without expiring newer state while current 401s still notify; browser test holds an old 401 across logout/new login; pending Save disables fields/generator/dismissal and then completes; recovery holds GET across lock or navigation; abandoned login cannot navigate/open after switching auth forms. Existing lifecycle scenario additionally asserts unlock focus and the peer discard notice. Existing modal axe scans pass with the new groups. Saving-state screenshots at 1440x900 and 360x800 were visually inspected; the persistent footer fits and body scrolls. UI evidence checker and active documentation links pass. User screenshot changes were backed up/restored around browser and smoke runs.

Final local commands: lint/typecheck pass; all 21 unit/component/API tests pass in 5 files (10.77 seconds); all 16 browser scenarios pass (1.1 minutes); production build and actual HTTPS API-process-restart smoke pass. The initial five fixes first passed 15 browser scenarios; adding the related auth-navigation guard produced the final 16-scenario suite. An overly narrow callback return type was caught by typecheck and explicitly annotated before final verification. No crypto parameters, server ownership or rate protection were weakened.

These executions are independent Codex follow-up, not CodeZero or Shivam execution. Third-activity personal verification, explain-back and submission remain Pending. Clipboard contents, physical memory erasure, already-sent writes and polling intervals retain the documented limitations.

Third-review source commit `a6e5f8d` passed [GitHub Actions run 50160521581](https://github.com/shivam2931120/securevault-mern/actions/runs/50160521581): lint/typecheck, 21 tests, build, all 16 browser scenarios and production restart smoke. Vercel release `dpl_A75aTb7rLVNCgEAdyDt7gMBS1fsp` is Ready. The third review’s independent user verification is still Pending.

## Activity 3 user verification — local MongoDB prerequisite

Shivam supplied screenshots of a failed verification attempt: two Mongo-backed suites failed their setup with ECONNREFUSED 127.0.0.1:27017 (11 other tests passed / 10 skipped), and the browser test server could not start for the same reason. This is not recorded as a passing user verification. Inspection confirmed the existing mongo:8.0.16 container was stopped. It was started with its existing named volume; no data was reset.

`npm run db:up` now uses `docker compose up -d --wait mongo`, so its health check completes before the next command. MongoDB became healthy, its ping returned 1, and Codex’s subsequent npm test passed all 21 tests (5.73 seconds). Test ports 4000/5173 were free. README and Code0 commands now include the database prerequisite. This restores the environment; activity 3 still awaits the user's successful rerun.

## User verification of CodeZero activity 3 — successful rerun

Shivam supplied a subsequent terminal screenshot showing `npm run db:up && npm test && npm run test:e2e` finishing with all **16 browser scenarios passed (45.3 seconds)**. Because && was used, database startup and npm test exited successfully before the browser suite executed. The unit-test summary/count and duration are not visible in that screenshot; they are not presented as directly observed user output. This successful rerun supersedes the earlier stopped-Mongo prerequisite failure for activity 3's completion status, without removing the failure history. All three actual Code0 activities now have independent user verification evidence. Personal explain-back and actual submission remain separate pending gates.
