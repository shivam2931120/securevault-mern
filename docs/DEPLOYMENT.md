# Deployment runbook

Vercel deployment: https://securevault-mern.vercel.app — terminal UI and API are online with Atlas connected and readiness returning 200. Live browser CRUD and encrypted Atlas storage have been verified. Follow [Vercel + Atlas](VERCEL-ATLAS.md) for setup and credential updates. The Docker/manual hosting paths below remain alternatives. No paid database resource has been provisioned.

## Local development

Use Node in .nvmrc. On this workstation the isolated toolchain is `/home/shivam/.local/node24/bin`; prepend it to PATH if your shell still selects Node 22. Run `npm ci`, `cp .env.example .env`, `npm run db:up`, then `npm run dev`. Wait for MongoDB readiness; client http://localhost:5173 proxies API port 4000. `npm run db:down` stops MongoDB without deleting its named volume. Never run `docker compose down -v` on data you want to retain.

## Managed host / Atlas

Build with `npm ci && npm run build`. Set NODE_ENV=production, PORT to the platform port, APP_ORIGIN to the exact HTTPS origin without a trailing slash, and MONGODB_URI to a dedicated Atlas database URI using an application user with readWrite on that database only. Set SESSION_TTL_HOURS=8 or omit it. Use `npm start`. TLS should terminate at the host, forwarding to Express. Health: /api/health; readiness: /api/ready. Do not log environment values or set MongoDB variables with a VITE_ prefix. Atlas requires an appropriate network allowlist; avoid exposing a self-hosted MongoDB port publicly. Manual local MongoDB can use the same .env URI without Docker.

## Single-server Docker with HTTPS

On a Linux Docker host with ports 80/443 reachable, point your domain's DNS to that host. Create a private `.env.production` with VAULT_DOMAIN (hostname only), MONGO_PASSWORD and MONGO_ROOT_PASSWORD. Generate separate URL-safe hexadecimal passwords using `openssl rand -hex 32`; do not copy them into documentation or Git. Set restrictive file permissions. Run:

```sh
docker compose --env-file .env.production -f compose.production.yaml up -d --build
docker compose --env-file .env.production -f compose.production.yaml ps
curl --fail https://YOUR_DOMAIN/api/ready
```

Caddy obtains a certificate and forwards one origin to Express; MongoDB has no public port. Mongo initialization creates a readWrite application user on a fresh volume. Environment password changes do not rotate existing MongoDB users; rotate through authenticated MongoDB administration. Back up the volume and test restore before upgrades. The admin credential is separate from the app credential. `stop` preserves all named volumes. Keep one API replica because rate limits are process-local. The compose selects TRUST_PROXY_HOPS=1 because Caddy is the only public entry and the app has no public port. Keep that topology; for managed hosts configure a known 0/1 hop path.

Validate registration, both entry types, reload/unlock, lock/logout, cookies, readiness, and persistence after restart. A local self-signed smoke certificate is solely a test fixture, never a public TLS deployment strategy.

## Verification

`npm run build && npm run smoke` builds separately then runs the production server with an isolated `securevault_smoke_<run>_test` database, a temporary HTTPS proxy/certificate, and Chromium. It restarts the actual API process, opens a deep SPA route, restores a locked session, unlocks persisted content, checks secure cookies and browser errors, and signs out. Requires openssl and `npx playwright install chromium`. `BROWSER_EXECUTABLE` may point at a local Chromium-family executable for offline testing.

API tests default to a unique securevault_<run>_test database. To use a separate test MongoDB instance, set TEST_MONGODB_URI for npm test or E2E_MONGODB_URI for npm run test:e2e to a dedicated securevault_<run>_test database URI. Never provide a personal/production database. Browser test workers inherit their exact run URI from the Playwright configuration. The smoke command intentionally uses a separate local database and retains the same URI across the process restart.
