# Assignment, PRD and TRD audit

Reviewed 18 December 2026 against all four original numbered inputs, current source and executed verification. The assessment contract is the assignment represented in the supplied PRD/master prompt; the original assessment message was not independently available in this checkout. Implementation is complete for P-01–P-10. Assessment completion still requires actual Code0 activities, independent explain-back and submission.

## Approved changes to the original inputs

| Original requirement | Later user instruction and current behavior |
|---|---|
| Slate/blue dashboard | Terminal CLI, black/green/amber, square panes, self-hosted monospace, restrained copy. Current contract: DESIGN.md and PRD.md. |
| Create at /vault/new | Create in an accessible modal over /vault. Successful save closes; Cancel/close/Escape discard. Legacy URL redirects. Edit/detail routes remain. |
| Express serves static client in production | Vercel serves static React and forwards /api to a listener-free Express Node function, still one HTTPS origin with Atlas. Standalone Express/Docker remains runnable. Shared Mongo counters enforce Vercel rate budgets. |
| Optional light theme | Deferred in favor of the user's explicit dark-only design. |

The original files in /home/shivam/SecureVault and root numbered copies remain historical inputs. docs/PRD.md and docs/TRD.md record the amendments rather than silently claiming the original wording matches deployment.

## Review findings and fixes

- W-03 tag count now applies after trimming and deduplication: repeated tags do not consume the ten distinct-tag allowance; eleven distinct tags still fail.
- Successful mutations previously depended on a subsequent full-list refresh. A successful database write followed by failed GET could present a false save failure and encourage a duplicate create. Create/update now authenticate/decrypt the confirmed server response into the memory cache; deletion removes its item only after confirmed DELETE. No optimistic mutation or second list fetch is needed. Generation checks prevent these updates after lock/logout.
- Updated stale source-map references, submission hosting status, specification routes/design/deployment, and traceability evidence.
- Added a browser regression that blocks list reads after registration, creates and edits one note, verifies explicit refresh failure preserves the record, then deletes it. Exactly one create and only the intentional refresh GET occur. The same workflow exercises duplicate-tag normalization.

## Requirement review

| Contract | Implementation/evidence |
|---|---|
| Assignment: real MongoDB, Express, React, Node | Typed workspace source; actual Mongo integration tests, process-restart smoke, live Atlas workflows. |
| P-01–P-03, W-01/W-02 | Normalized registration, exact master-password preservation and confirmation/recovery notice; Argon2id server credentials; independent local AES key; real opaque sessions; reload locked. |
| P-04, W-03 | Password/note CRUD; shared strict limits; encrypted title/type/content/tags/favourite; masked passwords; safe links; confirmed delete; atomic revisions; unreadable-item isolation. |
| P-05, W-04 | Local case-insensitive title/username/URL/tag/note search, password exclusion, type/favourite filters, distinct empty/no-match states. |
| P-06, W-05 | Local Web Crypto generator, unbiased sampling, 12–64 length, enabled-class coverage, explicit copy/insert/save. |
| P-07/P-08 | Manual/idle/reload/cross-tab/logout cleanup, generation guards, background deadline checks, honest clipboard success/failure. |
| P-09, W-06 | Session-owned queries, strict bodies, validation, sanitized errors, 400/401/403/404/409/413/415/429/500/503 paths, Origin/JSON/body/rate guards. Real DB; no mock fallback. |
| P-10 | Native accessible modal and labels, keyboard/focus behavior, axe and real 360/1440px screenshots; loading/error/empty/locked states. |
| TRD protocol v1 | Independent 16-byte salts; PBKDF2-SHA256 600000; nonextractable AES-256-GCM; fresh 12-byte IV and 128-bit tag; exact verifier/item AAD; canonical strict envelopes; schema check before encryption/after decryption. |
| TRD session/transport | Eight-hour independent expiry, SHA-256 hashes of 32-byte random tokens, production __Host Secure/HttpOnly/Strict cookie, no-store, same origin and CSP. |
| TRD reproducibility | Pinned versions/lockfile, Node 24, Mongo 8.0.16 compose volume, startup/readiness failures, non-destructive db stop, isolated test DB checks, standalone build/start and Vercel adapter. |
| T-01–T-16 | See REQUIREMENTS-TRACEABILITY and TEST-REPORT for commands, assertions and actual run results. |
| Assignment documentation | Nine README topics present; API/security/provenance/setup/walkthrough/screenshots/limitations supplied. Code0 activity slots are Pending, not completed evidence. |
| Public repository/deployment | Public GitHub source and verified HTTPS Vercel/Atlas deployment; direct CLI deploy works. Automatic Git deployment still requires repository permission. |

## Remaining assessment gates

1. Complete 3–5 actual Code0 activities with assistance received, independent checks, outcomes and evidence. Installation alone is insufficient. User supplied three actual reviews on 18 December; activities 1 and 2 have user test verification, while activity 3 verification remains pending. See CODE0-ACTIVITY-LOG.
2. Review source and answer explain-back questions personally.
3. Confirm the original assessment's actual receipt time and submission destination; submit within its deadline and retain acknowledgement. No email/form has been sent.

P-12 sorting and P-13 theme switching remain optional/deferred. Neither is a missing P0. No additional application features are required to close the identified implementation gaps.

Actual CodeZero review follow-up: shared-cookie account/key pairing, fresh unlock parameters, ambiguous-create retry reconciliation and registration field errors were independently confirmed and addressed. Its persistence concern was corrected using scripts/smoke.mjs, which restarts the production Node process. See code0-evidence/01-architecture-review.md and TEST-REPORT.md.

The second actual review led to additional VaultItem document validators reusing existing shared rules. The strict API boundary already enforced these fields; model-level direct-save/validated-update behavior now has an independent MongoDB regression. Raw database writers, model casting/update-validator caveats and memory-only retry limits are documented without claiming ciphertext authentication on the server.

The third actual review led to lifecycle-scoped 401 notifications, disabled editing during saves/recovery, unlock focus, guarded recovery/auth navigation and consistent peer-lock explanations. Original clipboard/memory/write/polling limitations remain documented. See code0-evidence/03-lock-ux-review.md and TEST-REPORT.
