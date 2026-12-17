# Code0 activity 1 — user-supplied review evidence

Reported by Shivam in this conversation on 18 December 2026; exact Code0 execution time was not supplied. The preceding screenshot shows CodeZero open in VS Code, this repository selected, and Codex selected as provider. Installed extension version observed independently: frigga.code0 2.3.4. No model/version claim beyond the supplied evidence is necessary.

## Prompt supplied for the actual review

> Review the tracked source of this SecureVault MERN project. Do not read .env or credential files or change code. Trace registration, login, local unlock, and entry saving from React through Express to MongoDB. Explain the two salts, session ownership, browser encryption, and modal save behavior. Compare docs/PRD.md and docs/TRD.md with the implementation. Cite files inspected and identify any gaps. Do not claim tests ran.

## Response supplied by the user

This is a condensed record of the pasted CodeZero response, not a separately exported transcript. CodeZero reported inspecting tracked working-tree source with clean Git status/diffs, without reading environment/credential files, changing code or running tests. The user-pasted UI history mentioned one command that did not complete; its command/error was not included, so no cause or successful retry is inferred.

The review traced registration/login, independent auth/vault salts and derivations, Argon2id credential hashing, opaque hashed sessions, owner/revision queries, reload-to-locked/local unlock, generation-aware lock cleanup, AES-GCM with UUID-bound AAD, and modal save responses. It cited Auth.tsx, crypto.ts, shared schemas, authRoutes.ts, auth.ts, models.ts, VaultContext.tsx, App.tsx, vaultRoutes.ts, EntryForm.tsx and NewEntryDialog.tsx.

Reported findings:

1. Shared-cookie account changes could leave another tab's displayed identity and AES key stale, allowing ciphertext for A to be submitted under B's session.
2. A committed create with a lost response could produce a duplicate on retry because each submit generated another UUID.
3. Unlock reused cached parameters instead of requesting authenticated parameters again.
4. Registration displayed generic errors despite structured API field errors.
5. Persistence verification was not established by the source it reviewed; its cited API test disconnected/reconnected Mongoose rather than restarting the API.

## Independent follow-up by Codex, outside Code0

Source inspection confirmed findings 1–4. Finding 5 was incomplete: scripts/smoke.mjs explicitly stops and starts the built production Node process against the same MongoDB, then reloads/unlocks the persisted item. The review correctly did not claim to run tests; it did not inspect this additional persistence evidence.

Accepted fixes:

- Client vault calls supply an expected-account header. The server still derives ownership solely from the session and rejects a mismatched precondition before processing an item. Authenticated polling compares identity/parameters, local unlock fetches current /auth/me, and interactive authentication signals other tabs to lock.
- A create draft retains one UUID and retries an unchanged encrypted attempt. On duplicate 409, it reads the owner-scoped item and accepts success only if ciphertext, IV and crypto version match exactly. Changed content is never silently substituted for an earlier committed entry.
- Registration associates actual validation messages with their fields through aria-invalid/aria-describedby.
- Added actual browser regressions for unannounced cookie replacement, fresh unlock parameters, committed-create response loss and accessible registration errors. Existing API ownership checks now include a mismatched expected-account write.

Source commit: `31ef6a5`. Actual command results are recorded in TEST-REPORT.md. Those checks were executed by Codex independently of Code0; they are not attributed to Shivam or to the CodeZero review.

## User-executed independent verification

Shivam subsequently supplied three screenshots of his VS Code terminal showing:

- `cd /home/shivam/securevault-mern` and the Node 24 PATH setup.
- `npm test`: 5 files / 19 tests passed, 9.44 seconds.
- `npm run test:e2e`: all 11 scenarios passed, 44.1 seconds, returned to the shell prompt.

The same terminal output contained `ERR_ERL_CREATED_IN_REQUEST_HANDLER` diagnostic stacks during the Vercel integration test. Passing assertions did not mean warning-free execution. The function had cached Express after first-request initialization; the follow-up constructs Express and its limiters once at function instance initialization, preserving shared Mongo counters and normal validation. The function regression now rejects unexpected console errors and tests an independently created unconfigured instance’s 503/liveness behavior.

This completes the evidenced review plus independently reproduced tests for activity 1. Personal explain-back and two further actual CodeZero activities remain pending. The screenshots remain in the conversation; this document records their visible results without inventing additional execution logs.
