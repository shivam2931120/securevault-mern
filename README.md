# SecureVault MERN

A focused password and secure-notes vault built with MongoDB, Express, React and Node. Entries are encrypted in the browser before transmission. This is an educational assessment demonstration; use synthetic credentials. There is no recovery for a lost master password.

[Public repository](https://github.com/shivam2931120/securevault-mern)

**Assessment status:** implementation and local evidence are available; three actual Code0 reviews are recorded; the third review’s independent verification, explain-back and submission remain **Pending**. [Vercel deployment](https://securevault-mern.vercel.app) is online and connected to MongoDB Atlas. Live registration, password/note CRUD, reload/unlock and logout/login have been verified. See [submission checklist](docs/SUBMISSION-CHECKLIST.md).

## Features

- Add entries in a modal over the vault; successful save closes it, Cancel/Escape discard the draft.
- Register/login, opaque cookie sessions, local unlock, manual and five-minute idle lock; reload restores a locked session.
- Encrypted password/note CRUD, local search, type/favourite filters, safe URL links, reveal/copy and confirmed deletion.
- Cryptographic password generation (12–64 characters, class controls, explicit copy/insert/save).
- Ownership checks, strict validation, stale-revision conflicts, request limits, useful failure states, responsive keyboard-accessible screens.

## Technologies and architecture

Node 24.24.0; TypeScript strict; npm workspaces; React 19/Vite 7/React Router/Tailwind 3; Express 5; MongoDB 8/Mongoose 9; Zod; native Web Crypto; Argon2id; Vitest, RTL, Supertest, Playwright and axe. Exact package versions are pinned in package-lock.json.

```text
React form → validate → browser AES-GCM ciphertext → Express session/ownership → MongoDB
React view ← validate/decrypt locally ← owner-filtered encrypted response ← MongoDB
```

`client/` owns UI/crypto; `server/` owns HTTP/auth/DB; `packages/shared/` owns strict contracts; `tests/` contains real MongoDB and browser checks. Vercel serves the built SPA and an Express Node function from one HTTPS origin; standalone Node/Docker serves both through Express. [Walkthrough and explain-back questions](docs/IMPLEMENTATION-WALKTHROUGH.md) · [API](docs/API.md) · [security boundary](docs/SECURITY.md).

## Vercel deployment

The [live application](https://securevault-mern.vercel.app) and API are connected to Atlas; readiness and real browser workflows have passed. Follow the [Vercel + Atlas guide](docs/VERCEL-ATLAS.md), put your Atlas URI in the ignored `.env.production.local`, then run `npm run deploy:vercel`. This helper checks connectivity, adds the sensitive production variable through stdin, redeploys, and checks readiness. GitHub automatic deployments still need Vercel repository access.

## Installation and setup

Install the Node version in .nvmrc, npm, and Docker Compose (or use manual MongoDB/Atlas). On the implementation workstation Node 24 is available at `/home/shivam/.local/node24/bin`; prepend that directory to PATH if needed.

```sh
npm ci
cp .env.example .env
npm run db:up
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to port 4000. `npm run db:up` waits for MongoDB health before returning; no mock fallback exists. `.env` lives at the project root. It contains NODE_ENV, PORT, MONGODB_URI, APP_ORIGIN and SESSION_TTL_HOURS=8. Browser configuration never receives the Mongo URI. `npm run db:down` stops MongoDB while preserving its named volume; do not delete volumes to fix connection issues. See [manual MongoDB, Atlas, and deployment instructions](docs/DEPLOYMENT.md).

## Run and verify

```sh
npm run db:up
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run smoke
```

Use test ports 4000/5173 only when the dev server is stopped. API tests refuse non-test database names; the browser and smoke use dedicated test databases, never the personal development database. Production smoke also requires openssl. `BROWSER_EXECUTABLE=/path/to/chromium` optionally selects an installed Chromium-family browser.

For production, configure `.env` with NODE_ENV=production, the real HTTPS APP_ORIGIN and MongoDB URI; run `npm run build && npm start`. Express listens on PORT (default 4000), behind your HTTPS host/proxy. [Docker deployment runbook](docs/DEPLOYMENT.md) provides separate database credentials and persistent volumes. [Test report](docs/TEST-REPORT.md) distinguishes actual results from pending checks.

## Screenshots and demonstration

These captures come from the running application using synthetic accounts and entries.

![Desktop vault](docs/screenshots/vault-desktop.png)

[Mobile vault](docs/screenshots/vault-mobile.png) · [Login screen](docs/screenshots/login-desktop.png)

Demo: register → generate/insert/save a password → add a note → search/filter → reveal/copy → edit → lock/unlock → reload/unlock → delete → logout/login. Create a new synthetic account; there is no shared demo credential or reset endpoint.

## AI development experience and Code0 tasks

Codex independently implemented the application from the supplied PRD/TRD/master prompt. It used terminal checks, real MongoDB, browser tests and screenshots to validate generated code. Browser testing identified a real envelope-versus-response-metadata bug that unit tests initially missed; a regression assertion now covers stored responses. A dependency audit prompted upgrades to patched versions, including Mongoose 9. AI-generated claims were checked against execution rather than assumed correct.

**Code0 usage: three actual reviews recorded.** Shivam supplied a CodeZero architecture/requirements review; its findings and the independently executed Codex follow-up are recorded in [activity 1 evidence](docs/code0-evidence/01-architecture-review.md). Shivam supplied his own passing 19-test and 11-scenario browser results. A second [MongoDB/CRUD review](docs/code0-evidence/02-mongo-crud-review.md) identified additional model-validation protection, implemented and checked separately by Codex. Shivam supplied his own passing 9-test API/Mongo verification, including the new model regression. A third [lock/modal UX review](docs/code0-evidence/03-lock-ux-review.md) identified lifecycle/error/focus/editing gaps, addressed and checked separately by Codex; its user verification and personal explain-back remain Pending. This Codex session alone is not evidence of Code0 usage. The assessment requires 3–5 actual activities through the VS Code extension, separately from editing in Zed. Prepared checkpoints are architecture mapping, encrypted MongoDB CRUD, authentication/ownership review, lock/UI behavior, and test/refactor review. No outcomes, dates, screenshots, provider, or versions have been fabricated. Follow the [Code0 setup and three review activities](docs/CODE0-SETUP.md), then complete the [activity log](docs/CODE0-ACTIVITY-LOG.md) with real assistance, independent verification and outcomes before submission.

## Scope, provenance and limitations

Fresh source written for this project; no code copied from the earlier Next.js/mobile repository. The idea and supplied specifications originate from the earlier SecureVault. [Provenance](docs/REUSE-NOTES.md).

Not an audited password manager. No recovery, password changes, MFA, autofill, migration, sharing, offline mode or integrations. Browser compromise can expose unlocked data. Weak passwords permit offline guessing; params enables email enumeration; a derived login secret can be replayed. Clipboard clearing and physical JavaScript memory erasure are not guaranteed. Small-vault loading/search and standalone in-memory rate limits limit scale; Vercel uses shared MongoDB counters. [Complete limitations](docs/SECURITY.md).

[PRD](docs/PRD.md) · [TRD](docs/TRD.md) · [requirements/evidence](docs/REQUIREMENTS-TRACEABILITY.md) · [compliance audit](docs/COMPLIANCE-AUDIT.md) · [submission checklist](docs/SUBMISSION-CHECKLIST.md).
