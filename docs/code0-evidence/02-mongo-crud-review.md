# Code0 activity 2 — MongoDB models and encrypted CRUD

Shivam supplied this CodeZero response in the conversation on 18 December 2026; exact execution time was not supplied. Same installed extension/provider setup as activity 1: frigga.code0 2.3.4 and Codex. This file condenses the user-pasted response; it is not a separately exported transcript.

## Actual prompt

> Review the tracked MongoDB models and encrypted CRUD implementation. Check session ownership, strict validation, UUID uniqueness, atomic revision conflicts, and recovery after a lost create response. Explain what the server can and cannot validate inside ciphertext. Cite inspected files and report concrete findings. Do not read environment or credential files, change code, or claim tests ran.

## Assistance received

CodeZero reported inspecting tracked working-tree source without reading credentials/environment files, editing files or running tests. It observed two modified screenshot files, matching the user's prior browser verification. It cited auth.ts, vaultRoutes.ts, models.ts, database.ts, shared schemas, EntryForm.tsx, VaultContext.tsx, crypto.ts and API/browser test source.

Confirmed invariants: session-derived ownership; expected-account header as a precondition only; strict API bodies and canonical envelopes; global UUID index; atomic owner/revision-qualified updates/deletes; owner-scoped 404/409 distinction; explicit item serialization; retained create UUID and exact-envelope reconciliation.

Concrete finding: the item Mongoose schema enforced basic types/required/strict fields but did not independently validate UUID syntax, canonical envelope bounds, version 1 or positive integer revisions. Zod already enforced these at every public API mutation. Thus this was an additional model-layer protection opportunity, not a demonstrated public API validation bypass.

Limits correctly identified:

- Retry reconciliation is client-side; repeated create still receives HTTP 409 before the client compares the owner-scoped item.
- The draft UUID/envelope exists only while its form is mounted. Lock, close or reload clears that state. Re-entering content later may create another entry.
- A changed draft or concurrently changed stored envelope is not silently accepted as the old successful attempt.
- A later deletion can race the existence query and affect 404 versus 409 reporting; it cannot bypass the atomic mutation precondition.
- Without a vault key the server cannot authenticate AES-GCM tags/AAD, validate decrypted fields/URLs/JSON or prove client randomness/IV freshness. Valid-looking arbitrary ciphertext can be stored and later be unreadable.

## Independent Codex follow-up, outside CodeZero

Accepted: reuse the existing shared envelope/revision rules in VaultItem field validators. Document saves now reject malformed IDs, version, ciphertext/IV and revisions; application update paths already use runValidators. A real MongoDB regression exercises direct model creates and a validated update and checks the stored record remains unchanged after rejected writes.

Retained: memory-only retry state and exact comparison. Persisting drafts/retry plaintext would conflict with the documented lock/reload cleanup boundary. No idempotent-POST or database-wide enforcement claim was added. Mongoose validation can be bypassed by raw collection access or updates without validators; future internal writers must follow the application boundary. Schema validation does not decrypt ciphertext.

Follow-up source commit: `914fa5d`. Commands/results are recorded in TEST-REPORT.md. These are Codex follow-up checks and are not attributed to CodeZero or Shivam.

## User-executed independent verification

Shivam supplied a VS Code terminal screenshot showing his Node 24 PATH export followed by `npm test -- tests/api.test.ts`. The result is one test file / 9 tests passed, duration 5.55 seconds; the direct-model validation regression is visibly listed and passed. No additional execution logs are inferred from the screenshot. This is distinct from Codex’s earlier 4.49-second run.

The earlier terminal npm lookup problem is resolved by selecting the existing Node 24 installation; its path was also added to shell startup files for future terminals. This was a workstation setup issue, not an application/test failure.

The actual review plus independently reproduced API tests complete the evidence for activity 2. A third actual activity and personal explain-back remain pending.
