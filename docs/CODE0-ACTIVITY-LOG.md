# Code0 activity log

Status: Pending. User confirmed no Code0 activities have been performed yet. This implementation was generated independently with Codex; this session is not evidence of using Code0.

Setup observed 18 December 2026: official VS Code 1.151.0 and frigga.code0 2.3.4 installed; Codex CLI 0.178.0 is authenticated with ChatGPT. Launch is blocked by Ubuntu sandbox-helper ownership until the user completes the administrator repair in [CODE0-SETUP.md](CODE0-SETUP.md). Frigga sign-in, seat, indexing and actual Code0 turns have not been observed. Installation does not count as an activity. Follow that setup guide for three selected prompts and independent checks; retain genuine redacted evidence under docs/code0-evidence/. Zed remains usable for normal editing.

## Activity 1 — Understand the architecture and migration

Status: Pending

Prompt to run:

> Read the supplied SecureVault PRD and TRD and inspect this checkout. Identify the frontend, API, database, browser encryption, session, and ownership boundaries. If old SecureVault code is available, identify Next.js/Supabase assumptions that must change for MERN. Explain the smallest implementation structure. Distinguish files you inspected from suggestions. Do not claim features already work.

Date/time and timezone: Not recorded

Code0 version/provider: Not observed

What Code0 helped with: Pending actual response

Accepted/changed/rejected suggestions: Pending

Files/commit: Pending actual activity

Independent verification and result: Pending; use actual commands and observations

Outcome: Pending

Evidence path: No evidence exists yet. Suggested: docs/code0-evidence/01.md

## Activity 2 — MongoDB models and encrypted CRUD

Status: Pending

Prompt to run:

> Trace User, Session, and VaultItem from validation to Mongoose. Review or help implement encrypted CRUD according to the TRD. Every item query must use the authenticated session owner, strict envelope validation, UUID uniqueness, and revision checks. Show how duplicate IDs and stale edits are handled. Explain what the server cannot validate because content is encrypted.

Date/time and timezone: Not recorded

Code0 version/provider: Not observed

What Code0 helped with: Pending actual response

Accepted/changed/rejected suggestions: Pending

Files/commit: Pending actual activity

Independent verification and result: Pending; use actual commands and observations

Outcome: Pending

Evidence path: No evidence exists yet. Suggested: docs/code0-evidence/02.md

## Activity 3 — Authentication and authorization review

Status: Pending

Prompt to run:

> Review registration, login, auth params, cookies, logout, session expiry, Origin checks, and vault ownership. Attempt to explain an attack where user B sends user A's UUID or a forged userId. Identify specific code paths and propose tests. Distinguish server authentication from browser key verification. Do not assume encryption replaces authorization.

Date/time and timezone: Not recorded

Code0 version/provider: Not observed

What Code0 helped with: Pending actual response

Accepted/changed/rejected suggestions: Pending

Files/commit: Pending actual activity

Independent verification and result: Pending; use actual commands and observations

Outcome: Pending

Evidence path: No evidence exists yet. Suggested: docs/code0-evidence/03.md

## Activity 4 — React lock lifecycle and UX

Status: Pending

Prompt to run:

> Inspect the React auth/vault state and sensitive forms. Help implement or review manual/idle lock, reload-to-locked behaviour, logout cleanup, clipboard errors, and async cancellation. Check whether a late fetch/decryption can repopulate plaintext after lock. Review accessible dialogs and empty/error states. Keep the design within the PRD.

Date/time and timezone: Not recorded

Code0 version/provider: Not observed

What Code0 helped with: Pending actual response

Accepted/changed/rejected suggestions: Pending

Files/commit: Pending actual activity

Independent verification and result: Pending; use actual commands and observations

Outcome: Pending

Evidence path: No evidence exists yet. Suggested: docs/code0-evidence/04.md

## Activity 5 — Test gaps and refactoring

Status: Pending

Prompt to run:

> Compare the PRD P0 requirements and TRD T-01–T-16 against implemented code and existing test results. Identify untested important behaviours, duplicated code worth simplifying, and inaccurate README claims. Help close the gaps without expanding scope. Do not mark an unrun test as passed or a pending Code0 activity as complete.

Date/time and timezone: Not recorded

Code0 version/provider: Not observed

What Code0 helped with: Pending actual response

Accepted/changed/rejected suggestions: Pending

Files/commit: Pending actual activity

Independent verification and result: Pending; use actual commands and observations

Outcome: Pending

Evidence path: No evidence exists yet. Suggested: docs/code0-evidence/05.md
