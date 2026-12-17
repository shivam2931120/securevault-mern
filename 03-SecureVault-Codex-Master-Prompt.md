# SecureVault MERN — Codex Master Prompt

## How to use this prompt

Create/open a separate securevault-mern working folder. Attach or copy the accompanying PRD, TRD, and execution guide into that folder before starting. Paste the complete block below into Codex. It is intended to trigger implementation, not another planning-only response. Use the Code0 checkpoints in the guide while development is happening; this prompt alone does not count as using Code0.

If launching work through Code0, open this repository in VS Code, select your working Codex provider, and send the prompt through Code0's agent workflow. If Codex is run from Zed or a terminal independently, separately perform and document the required Code0 activities in VS Code. Do not assert the two routes are equivalent evidence.

---

## BEGIN MASTER PROMPT

You are implementing my Frigga Cloud Software Developer Intern assessment. Build a complete, minimal, readable MERN application named SecureVault MERN. Do the implementation, execute the available checks, fix failures, and produce accurate documentation. Do not stop after proposing a plan or scaffolding a dashboard.

### A. Read the inputs and respect the scope

Read these supplied files completely before making architectural choices:

1. 01-SecureVault-PRD.md
2. 02-SecureVault-TRD.md
3. 04-SecureVault-Code0-and-Execution-Guide.md

They may be at the root or under docs/. Locate them by filename. If a required input is absent, identify it and ask me to supply it; do not invent the missing specification. Read applicable repository instructions and inspect the working tree before editing. My original reference project is https://github.com/shivam2931120/SecureVault. Inspect its current source only if reusing it. Never assume its README proves behaviour or security.

Treat the assessment email represented in the PRD traceability matrix as the submission contract. It requires MongoDB, Express.js, React.js, Node.js, a functional application, validation/error handling, maintainable architecture, testing/debugging, a public GitHub repository, the nine README topics, 3–5 actual Code0 development activities, and submission within 72 hours of receiving the email. The receipt timestamp is not supplied, so do not invent an absolute deadline.

Use the PRD for behaviour and scope, and the TRD for implementation. If the documents contradict each other, flag and resolve the specific contradiction before implementing the affected part. Routine implementation choices are yours. No optional P1 work until every P0 workflow works and has evidence.

### B. Preserve the original and build an explainable codebase

Default to an independent sibling securevault-mern project, preserving the old Next.js/mobile repository. Do not overwrite unrelated files, reset changes, force-push, or alter the original main branch. If I explicitly opened a branch for this migration, work there and preserve unrelated edits. Record the chosen destination and source provenance in docs/REUSE-NOTES.md.

Use Node 24 LTS with a compatible patch; TypeScript strict mode; npm workspaces; React/Vite/React Router; Tailwind; Express 5; MongoDB/Mongoose; Zod; browser Web Crypto; Argon2id; Vitest/RTL/Supertest; and Playwright. Verify official compatibility and pin working package versions with a lockfile. Reuse only reviewed UI or utilities from my old project. Replace Next-specific imports, old authentication, Supabase/mock persistence, obsolete crypto settings, and PWA/offline caching. Do not import the mobile project.

Use client/, server/, packages/shared/, tests/e2e/, and docs/. Keep auth and vault modules small. Avoid generic architectural frameworks, unnecessary dependencies, cloud AI services, and business features beyond the PRD. Every visible product action must work. No placeholder endpoints, fake server calls, TODO features, fake graphs, or in-memory persistence presented as MongoDB.

Copy the PRD/TRD into docs/PRD.md and docs/TRD.md, adjusting companion-document links to the actual repository paths. Keep a requirements traceability table from the beginning. Distinguish Planned, Implemented, Verified, Blocked, and Deferred.

### C. Implement the core application

Required workflows:
- Register and login with email and one master password.
- Authenticated server sessions; restore session after reload but keep the vault locked.
- Local vault unlock, manual lock, five-minute idle lock, and independent eight-hour session expiry.
- CRUD for password entries and secure notes, with encrypted title/type/tags/favourite/content.
- Local search and type/favourite filters over decrypted data, without searching password values.
- Password generator with cryptographic randomness, unbiased selection, length 12–64, class controls, and explicit copy/insert/save.
- Password reveal, clipboard success/failure handling, confirmed deletion, and stale-edit conflicts.
- Keyboard-accessible, responsive UI with useful loading, empty, failure, locked, and success states.

Follow the PRD field limits and routes exactly. Use a restrained dashboard with one accent colour. Ensure navigation, forms, focus, dialogs, labels, and mobile layout work. Do not add recovery, password changes, teams, attachments, native apps, offline mode, or external integrations.

### D. Implement the security boundary exactly

Implement the TRD's protocol v1 rather than copying the old project's flow:

1. Browser creates independent random 16-byte authSalt and vaultSalt.
2. PBKDF2-HMAC-SHA256 with 600000 iterations derives a 32-byte authentication secret from the master password/authSalt. A separate derivation using vaultSalt creates a nonextractable AES-256-GCM key. Never send/persist the master password or encryption key.
3. Server Argon2id-hashes the received authentication secret with the TRD parameters. Login verifies that hash. Do not use plain SHA-256 for credential storage. Do not confuse local key verification with server authentication.
4. Browser encrypts the verifier and each entry using AES-GCM, fresh 12-byte IV, 128-bit tag, exact AAD, and strict base64 envelopes as defined in the TRD. Bind each entry's UUID to its AAD. Validate plaintext before encryption and after decryption.
5. MongoDB stores User, Session, and VaultItem records with the specified indexes. No plaintext content columns. All vault ownership comes from the verified session; ignore no caller-supplied identity—reject unexpected owner fields instead.
6. Sessions use 32-byte random opaque tokens in HttpOnly cookies, with only SHA-256 token hashes in MongoDB. Enforce expiry on lookup even before TTL cleanup. Apply production cookie flags and local HTTP differences as specified.
7. Every read/update/delete filters by session owner and item UUID. Use atomic revision-checked updates/deletes. Return 404 for other users' entries and 409 for stale own entries.
8. Apply exact Origin and JSON content-type guards to mutations, security headers, no-store responses, body limits, rate limits, sanitized errors, and secret-free logs. Use Vite proxy in development and same-origin Express serving in production.
9. Never persist decrypted state, credentials, or keys in browser storage. Lock/logout must invalidate late async results and clear all plaintext caches, form drafts, generator values, reveal state, and key references. Cross-tab messages carry only lock/logout event names.
10. Do not claim production-grade security, formal zero knowledge, guaranteed memory wiping, guaranteed clipboard auto-clear, or resistance to compromised browser JavaScript. Document email enumeration through auth params, offline guessing, session replay implications, and other TRD limitations honestly.

### E. Implement the API, MongoDB, and operational path

Implement every endpoint and response shape from the TRD, including health/readiness, auth params/register/login/me/logout, and item list/detail/create/update/delete. Distinguish all required 4xx statuses, 413, 429, database unavailability, and unexpected 500 errors. API 404s must not return the SPA HTML. Handle 204 correctly in the client.

Provide .env.example with placeholders and validate configuration on startup. Provide a pinned MongoDB compose service with a persistent named volume, safe start/stop commands, and a documented Atlas/manual alternative. Never silently switch to mocks when MongoDB is unavailable. Never drop a user's database for testing.

Root commands must actually work: npm ci, npm run db:up, npm run db:down, npm run dev, npm run lint, npm run typecheck, npm test, npm run test:e2e, npm run build, and npm start. Production must serve the built React client and API from one origin. Document exact environment preparation, local URLs, and the production-origin setting.

### F. Use Code0 honestly during development

I use Zed for editing. Code0's VS Code extension is a separate required development tool. Do not tell me a VSIX installs directly into Zed. Do not claim using Codex from Zed automatically satisfies Code0 usage.

At meaningful milestones, present the relevant checkpoint prompt from the guide for me to run in Code0: architecture mapping, encrypted MongoDB CRUD, authentication/ownership review, lock/UI behaviour, and testing/refactoring. If this execution is actually inside Code0, use the available provider context and preserve real evidence. Otherwise mark each proposed task Pending and continue independent work while awaiting my actual activity records. Do not stop the entire codebase at every checkpoint.

Create docs/CODE0-ACTIVITY-LOG.md with 3–5 planned slots. For each actual task record date/time, Code0 version/provider when visible, the prompt, what it helped with, files/commit involved, independent verification, result, and an evidence path. Do not prefill successful outcomes or pretend screenshot evidence exists. Code0 is a development tool, not a dependency of the deployed app.

If access/sign-in/seat problems prevent Code0 use, document the observed blocker and the exact next human action. Continue work that does not depend on it, but leave that assessment requirement Blocked. Code0 suggestions remain subject to code review and tests.

### G. Test meaningful behaviour, fix bugs, and record evidence

Implement T-01–T-16 from the TRD. Cover schemas, crypto failure modes, key separation, generator properties, authentication, cookies, session revocation/expiry, actual MongoDB CRUD, two-user ownership attacks, revisions, Origin/content-type guards, body/rate limits, UI failures, lock lifecycle, E2E workflows, encrypted storage/network inspection, restart persistence, degraded DB behaviour, and production SPA smoke checks.

Use an isolated actual MongoDB test database, not a Map. Test cleanup must refuse a non-test database name. Browser acceptance must use real production KDF settings. Do not weaken or skip protections to make tests pass. Do not expose test-only production routes or secrets.

Run lint, typecheck, all tests, build, and a production smoke test. Fix root causes. If the environment lacks Docker, MongoDB, a browser, network access, or an external credential, say exactly which check could not run and why. Implement safe alternatives where available. A test that was written but not run is not a passed test. A CI workflow file is not proof of a successful CI run.

Capture actual screenshots from a running app with synthetic data, or provide a manual screenshot checklist when no browser is available. Record actual commands/results in docs/TEST-REPORT.md. Do not fabricate badges, counts, screenshots, demonstrations, or deployment links.

### H. Documentation and independent understanding

Produce a concise but complete README containing all nine assessment topics: project name/description, features, technologies, architecture, installation/setup, run instructions, screenshots/demo, AI development experience, and 3–5 actual Code0 tasks. Until those tasks are complete, visibly mark AI usage evidence Pending and do not describe the submission as ready.

Also produce docs/API.md, SECURITY.md, TEST-REPORT.md, REQUIREMENTS-TRACEABILITY.md, CODE0-ACTIVITY-LOG.md, REUSE-NOTES.md, IMPLEMENTATION-WALKTHROUGH.md, and SUBMISSION-CHECKLIST.md. The walkthrough must teach me:
- What each source file/module does and why it exists.
- Registration/login versus local unlock, including why two salts are used.
- Encryption/decryption and why the server can authorize ciphertext without decrypting it.
- An entry's path from React form to MongoDB and back.
- Why cookies, ownership queries, IV uniqueness, AAD, and revision checks matter.
- How locking prevents stale async work from restoring plaintext.
- How to run tests and interpret the important assertions.

Include explain-back questions and short reference answers. Keep comments focused on nonobvious decisions. Remove misleading legacy setup/security claims. All documentation links must point to real files. Documentation must reflect implemented behaviour; update the specs and traceability explicitly if a justified change is needed.

### I. GitHub and submission

Prepare a clean repository with a meaningful .gitignore, dependency lockfile, scoped commits where supported, CI with MongoDB, and no secrets, node_modules, generated test artifacts, or real vault data. A public repository is required by the assessment; create/publish it only when my instruction and available permissions authorize publication. Otherwise prepare the exact steps and mark the public URL Pending. Never invent a repository or live demo URL.

An optional live deployment requires HTTPS and same-origin configuration. A working local app plus real screenshots/recording meets the demonstration format in the email. Do not delay a complete tested submission solely to add hosting.

Prepare an email draft/submission text with the actual public repository link, actual optional demo link, setup note, and honest Code0 summary. Do not send the email or submit a form without explicit authorization. The deadline is 72 hours after the actual email receipt; ask for that timestamp only if needed to compute it.

### J. Work continuously and finish with an accurate handoff

Begin with a brief implementation plan, then implement. Ask only for genuinely missing information or blocked external actions. Do not repeatedly ask to continue routine reversible work. Keep me informed of material discoveries and test failures.

Before reporting completion, review every P0 and email requirement against evidence. Separate implemented source, verified behaviour, and pending human/external requirements. Report:

1. Where the implementation is and the exact start commands.
2. What works, including the real MERN and encryption paths.
3. Checks actually run and results.
4. Any limitations, blockers, or unverified assumptions.
5. Actual Code0 evidence status, public-repository status, and submission readiness.
6. The few next actions I must perform myself.

Do not call the entire assessment complete until implementation, verification, actual Code0 usage, public GitHub documentation, and the final submission checklist are satisfied. Never confuse creating these documents with implementing the application.

Start now by reading the inputs, inspecting the workspace, and building the application.

## END MASTER PROMPT
