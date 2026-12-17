# SecureVault MERN — Product Requirements Document

Version: 1.1 · Original specification 16 December 2026; session amendments 18 December 2026

Current repository contract: this document incorporates the user’s later terminal design, Vercel hosting and modal-entry instructions. The root numbered documents remain the original inputs. See [compliance audit](COMPLIANCE-AUDIT.md).

## 1. Purpose and document status

Build a small, functional, browser-encrypted password and secure-notes vault for the Frigga Cloud Software Developer Intern assessment. A user can securely access their own vault, manage entries, generate passwords, and find saved information through a polished interface.

This document specifies work to implement. It is not evidence that the application, tests, deployment, or Code0 activities are complete. The assessment email supplied by Shivam is the primary source of submission requirements; “main requirements” means that email. The accompanying TRD specifies implementation. The Codex master prompt instructs an implementation agent to build the application and prove completion.

The idea comes from Shivam's existing SecureVault. Reusing the idea is consistent with the email's freedom to choose an application. The email does not explicitly approve reuse of existing code. Disclose any reused code and the new work; ask the evaluator if reuse eligibility is uncertain. Do not describe an old application as built entirely during the assessment.

## 2. Problem, audience, and value

Students and developers accumulate passwords, API credentials, and sensitive notes across scattered documents. SecureVault provides one searchable personal collection while demonstrating browser encryption, authenticated APIs, ownership checks, and persistent storage.

Primary persona: a student or developer managing a small personal vault. Secondary persona: an evaluator who needs to install, run, test, inspect, and understand the application quickly.

Value proposition: “A focused personal vault with browser encryption and a clear, explainable MERN architecture.” Describe it as an educational demonstration. Avoid claims such as production-grade, audited, military-grade, unhackable, or guaranteed zero knowledge.

## 3. Success criteria

1. React, Express, Node, and MongoDB all participate in real application workflows.
2. A new user can register, create an entry, reload, unlock, find, edit, and delete that entry.
3. Two users cannot read, modify, or delete each other's entries, even by changing request IDs.
4. Vault contents are encrypted before transmission and remain encrypted in MongoDB; plaintext titles, tags, usernames, passwords, URLs, and notes are absent from item API payloads and database records.
5. Restarting the server preserves accounts and entries. Losing MongoDB produces a clear failure instead of silently switching to a mock database.
6. The UI works with keyboard navigation and at mobile and desktop widths, including loading, empty, locked, failure, and success states.
7. Automated tests and a recorded manual workflow support the main claims.
8. README covers all nine requested topics. Three to five actual Code0 activities include help received, independent checks, outcomes, and evidence.
9. Shivam can explain the frontend-to-database flow, encryption boundary, authentication, authorization, and tests without relying on AI-generated claims.

## 4. Scope and priorities

All P0 items are mandatory. P1 is optional polish and must not delay verification or documentation.

| ID | Priority | Requirement |
|---|---|---|
| P-01 | P0 | Register using email, a master password, and password confirmation; explain lack of recovery before account creation. |
| P-02 | P0 | Login, logout, restore authenticated session, and unlock after page reload. |
| P-03 | P0 | Keep server authentication separate from the browser's unlocked encryption state. |
| P-04 | P0 | Create, view, edit, and delete password entries and secure notes. |
| P-05 | P0 | Search title, username, URL, tags, and note text locally after decryption; filter by entry type and favourites. |
| P-06 | P0 | Generate a password with length and character-class controls; explicitly insert it into a password form. |
| P-07 | P0 | Lock manually and after five minutes of inactivity. Clear keys, decrypted entries, drafts, and generated passwords on lock/logout. |
| P-08 | P0 | Show/hide and explicitly copy a password; explain clipboard limitations without claiming reliable automatic clearing. |
| P-09 | P0 | Server-side authentication, item ownership, validation, rate limits, consistent errors, and persistent MongoDB integration. |
| P-10 | P0 | Responsive UI, accessible forms/dialogs, loading indicators, empty states, and recoverable errors. |
| P-11 | P0 | Tests, CI, setup instructions, screenshots or demo, limitations, and honest Code0 evidence. |
| P-12 | P1 | Sorting by title or updated date and a small count summary. |
| P-13 | P1 | Dark/light preference and modest animation respecting reduced-motion settings. |

Explicitly out of scope: native/mobile applications, browser autofill extension, password reset/recovery, master-password changes, email verification, MFA, sharing, teams, payments, attachments, import/export, offline/PWA caching, breach-check services, cloud AI access to vault contents, and migration of old Supabase accounts or encrypted data. No external API is necessary for the core application.

## 5. Core workflows and acceptance criteria

### W-01 — Registration and first entry

Open Register → enter email and master password → accept the recovery notice → create account → land in an unlocked empty vault → create a password entry → see it in the list.

Acceptance:
- Email is trimmed and lowercased; password whitespace and characters are preserved exactly.
- Master password is 12–128 characters, allows spaces and paste, and requires matching confirmation. It is neither sent to the server nor saved in browser storage.
- Duplicate email produces a clear conflict message; malformed input produces field errors.
- Submit stays disabled during processing; failures preserve nonsensitive input and never create fake success states.
- A successful account creation establishes a real server session and encrypted MongoDB record.

### W-02 — Login, reload, lock, and logout

Login with the master password → access vault → lock → unlock with the master password → reload → authenticate session restored but vault remains locked → unlock → logout.

Acceptance:
- Wrong credentials do not authenticate. A known account with the wrong master password cannot decrypt its verifier or entries.
- Manual lock removes decrypted state; controls and UI render only the unlock screen.
- Five minutes without pointer, keyboard, or touch interaction locks the vault; returning to a throttled/background tab checks elapsed time before showing entries.
- Reload never restores keys or decrypted content from localStorage, sessionStorage, IndexedDB, or persisted state.
- Logout invalidates the server session and clears browser secrets, even if the UI was already locked. If a network failure prevents server logout, clear local secrets and show that server sign-out could not be confirmed.
- Expired sessions trigger local secret cleanup and login. A successful session check does not automatically unlock the vault.

### W-03 — Manage password entries and notes

Create → inspect → reveal or copy → edit → save → delete with confirmation.

Acceptance:
- Password entry fields: title, username (optional), password, URL (optional), tags, favourite flag.
- Secure note fields: title, note text, tags, favourite flag.
- Title: 1–100 trimmed characters. Password: 1–512 characters. Username: up to 254. URL: optional, at most 2,048, http/https only. Notes: up to 10,000 characters, required for secure-note entries. At most 10 distinct tags after trimming and deduplication, each 1–24 characters.
- Title, type, tags, and all content fields are encrypted in the stored item payload.
- Passwords are masked by default and after navigating away.
- Delete requires a clearly labelled confirmation and removes only the selected owner's entry.
- A stale edit is rejected with a conflict and an option to reload; it never silently overwrites a newer version.
- A corrupted entry displays an item-specific error and does not prevent access to healthy entries. Do not silently replace corrupted content with blanks.

### W-04 — Find an entry

Unlock → type a query → combine with type/favourite filter → open an entry → clear filters.

Acceptance:
- Search is case-insensitive and runs only in the browser over decrypted data.
- Search does not include password values and never sends query terms to the API.
- “No entries yet” and “No matching entries” have different messages and actions.
- Selecting a note never exposes password-specific controls.

### W-05 — Password generation

Open generator → choose length and classes → generate → copy or insert into a draft → save explicitly.

Acceptance:
- Length is an integer from 12 to 64; at least one class is selected.
- Enabled classes are uppercase, lowercase, digits, and symbols. Generated output contains at least one character from each enabled class and no character from a disabled class.
- Use browser cryptographic randomness and unbiased sampling; never Math.random.
- Generation is local, is not automatically saved, and does not send passwords to an API.
- Copy reports success only when the clipboard call succeeds. Unsupported clipboard access has a useful fallback message.

### W-06 — Failure and authorization paths

Acceptance:
- Invalid requests receive appropriate 400/401/403/404/409/413/429 responses; unexpected errors receive a sanitized 500 response.
- Requests without a valid session cannot list or mutate entries.
- User B's requests for user A's UUID return 404 and leave A's data unchanged.
- Sending an owner/user ID in a vault body is rejected; the server derives ownership from the verified session.
- Database outages show a retryable error and never destroy existing displayed records or claim a save succeeded.

## 6. Product experience

Routes: /register, /login, /vault, /vault/:id, /vault/:id/edit, /generator. Add entry opens a modal over /vault, without navigation; successful Save closes it, Cancel/close/Escape discard it. A failed save preserves the unlocked draft. The legacy /vault/new URL redirects to /vault. Lock is an authentication-layout state rather than a public data page.

Visual direction, as amended by the user: restrained Terminal CLI, dark only, black #0a0a0a, green #33ff00 primary, amber accents, self-hosted JetBrains Mono, square bordered panes, subtle scanlines and minimal copy. See DESIGN.md. Mobile navigation and dialogs must fit a 360px screen. Use text labels alongside important icons.

The list displays decrypted title, entry type, favourite state, and updated time. Never display password values in list previews. Use forms with visible labels, keyboard focus, inline validation, and a single obvious primary action. Dialogs trap focus, close safely, and restore focus to the trigger. Destructive actions need confirmation. Status announcements must be available to assistive technologies.

No placeholder settings, disabled “coming soon” controls, fabricated charts, fake testimonials, or irrelevant product features. Every visible primary action must work.

## 7. Quality and security expectations

- The scope is a demonstrable small personal vault, intended for hundreds rather than millions of entries; no performance promises without measurement.
- Browser encryption protects stored content under the documented threat model, not against a compromised browser, malicious application JavaScript, or an already unlocked session.
- HTTPS is required for deployment. localhost is permitted for development.
- Persist only ciphertext and necessary metadata in the item collection. Authentication secrets are stored as password hashes, and session tokens as hashes.
- Do not include real credentials in demo data, screenshots, logs, prompts, commits, or README.
- No guarantee of JavaScript memory erasure or clipboard cleanup; state these limitations accurately.
- Public deployment is optional in the email. A reproducible local application plus screenshots or a short recording is mandatory; a live deployment is useful if time permits.

## 8. Assessment traceability

| Email requirement / evaluation | Planned implementation | Required evidence |
|---|---|---|
| Practical problem and workflows | Personal encrypted vault; W-01–W-06 | README purpose and demo script |
| MongoDB | User, session, and encrypted item collections | Models, integration tests, restart check |
| Express + Node APIs | Explicit Express backend | Routes, API reference, successful requests |
| React frontend | React + Vite client | Source, build, browser walkthrough |
| Validation and common errors | Shared validation and centralized API errors | Negative tests and error UI |
| Structure and maintainability — 20% | Small modules, typed contracts, consistent conventions | Repository tree, lint/type checks |
| Technical implementation — 25% | Full end-to-end MERN workflows | Automated and manual test evidence |
| Problem solving — 15% | Encryption boundary, ownership, lock lifecycle, conflict handling | Decisions and edge-case tests |
| AI usage — 15% | 3–5 actual Code0 activities | AI activity log and redacted evidence |
| Functionality/testing — 10% | W-01–W-06 verified | Test report and CI |
| Repository/docs — 10% | Public repository and all nine README topics | Public URL and rendered README |
| Independent understanding — 5% | Walkthrough and explain-back questions | Shivam's reviewed answers |
| Submit within 72 hours | Relative plan in companion guide | Actual email receipt timestamp and submitted link |

## 9. Definition of done and honest status

Every P0 maps to implementation and verification in docs/REQUIREMENTS-TRACEABILITY.md. Allowed statuses: Planned, Implemented, Verified, Blocked, Deferred. Verified requires a concrete command result, test, or manual observation. Planned Code0 tasks do not count as actual usage. A missing Code0 seat, missing MongoDB, or missing public repository link is a real blocker for that respective requirement.

Deliver source, lockfile, environment example, exact setup/run/test commands, API reference, architecture, screenshots or recording, limitations, Code0 activity records, test report, and submission checklist. All links must resolve. No TODO placeholders in the application; human-only submission and tool evidence may remain clearly marked pending until actually completed.

## 10. Sources and companion documents

- Primary assessment: email pasted by Shivam in this conversation.
- Existing project: https://github.com/shivam2931120/SecureVault
- Technical design: TRD.md
- Implementation instructions: ../03-SecureVault-Codex-Master-Prompt.md
- Editor, Code0, timeline, and submission guidance: ../04-SecureVault-Code0-and-Execution-Guide.md

This specification is intentionally narrower than the existing project's web/mobile feature set so the assessed application can be completed, tested, and explained within the deadline.
