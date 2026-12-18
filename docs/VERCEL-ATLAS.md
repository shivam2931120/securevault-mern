# Vercel + MongoDB Atlas

Production URL: https://securevault-mern.vercel.app

The terminal UI and Node API are deployed and connected to Atlas. API liveness and readiness return 200. A live browser workflow verified registration/login, generated passwords, both entry types, note editing, reload-to-locked/unlock, deletion, and logout revocation. Actual Atlas item records and captured item request payloads contained ciphertext without the synthetic plaintext. Verification accounts were removed afterward. The earlier `securevault` Vercel project is unchanged.

## Finish Atlas setup

1. Sign in at https://cloud.mongodb.com and create a project for SecureVault. Create a **Free / M0** cluster; avoid selecting a paid tier by accident. Choose a region near your Vercel function region (the current deployment builds/runs in iad1).
2. In **Database Access**, create a separate password-authenticated database user, for example `securevault_app`. Grant **readWrite** on the `securevault` database; restrict it to this cluster. Your Atlas website login is not this database user's credential.
3. In **Network Access**, add your current IP for local connectivity. Standard Vercel egress is dynamic: Atlas's Vercel integration guide uses **0.0.0.0/0**. That permits connections from any IP, so use dedicated strong database credentials and synthetic assessment data. For a restrictive allowlist, configure Vercel static egress/private networking instead.
4. Open the cluster's **Connect → Drivers → Node.js** dialog and copy its `mongodb+srv://` URI. Replace the password placeholder with the database user's password (URL-encode reserved characters), and put `/securevault` before `?`. No manual collection creation is necessary; the app creates its collections/indexes on connection.
5. In Zed create the ignored local file `.env.production.local` at the repository root:

```dotenv
MONGODB_URI="<paste your complete Atlas driver connection string here>"
APP_ORIGIN=https://securevault-mern.vercel.app
```

Do not paste that URI into chat, commit it, give it a VITE_ prefix, or use the example placeholders as real values. `.gitignore` and `.vercelignore` exclude private env files. The helper restricts the file to mode 600.

The earlier documentation example used literal YOUR_ENCODED_PASSWORD/YOUR_CLUSTER placeholders. GitHub flagged that example as a possible URI credential; it was a false positive, not a production secret. The example above avoids embedding credential-shaped sample text.

## Apply the secret and deploy

This checkout is already linked to the new Vercel project. Vercel CLI is signed in on this workstation. Use Node 24 (the local toolchain is shown below):

```sh
cd /home/shivam/securevault-mern
export PATH="/home/shivam/.local/node24/bin:$PATH"
npm run deploy:vercel
```

The helper checks Atlas connectivity, passes MONGODB_URI to Vercel's encrypted production environment through stdin, sets the exact production APP_ORIGIN and TRUST_PROXY_HOPS=1, deploys the source, and checks `/api/ready`. The secret is never placed in command arguments or printed by the helper. If Atlas is not reachable, it stops before changing Vercel environment values. A missing file produces a clear, verified setup error. The existing production secret has now been configured; use this helper for future credential updates.

Alternatively, open **Vercel → securevault-mern → Settings → Environment Variables**, add `MONGODB_URI` as a sensitive Production value, and redeploy. APP_ORIGIN and TRUST_PROXY_HOPS have already been configured. SESSION_TTL_HOURS defaults to 8; NODE_ENV is production in the function. Never use `localhost` as the production Mongo URI. Preview deployments should use a separate database and their own exact APP_ORIGIN; do not share live vault data with previews.

After deployment, check https://securevault-mern.vercel.app/api/ready returns `200` with `database: connected`. Then use synthetic data to register, create both entry types, reload/unlock, edit/delete and log out. A healthy liveness endpoint alone is not database evidence.

## What is hosted where

- Vercel serves `client/dist` as static assets and SPA routes.
- A single Node function in `api/index.ts` handles `/api/*` using the existing Express app; API routes never fall through to the SPA.
- Atlas persists users, session hashes, encrypted vault items, and ephemeral hashed rate-limit counters.
- The function reuses a bounded MongoDB pool across warm requests. Vercel rate limits use atomic MongoDB counters shared across function instances; failed database access fails closed.
- The same HTTPS origin handles frontend and API cookies. No wildcard CORS or client-visible database credentials are required.

## GitHub automatic deployments

Direct CLI deployment succeeded. Vercel's attempt to connect `shivam2931120/securevault-mern` failed with a repository write/admin-access message. In Vercel's Git settings, connect the GitHub account that owns the repository and grant the Vercel GitHub App access to this repository, preserving existing repository selections. Then connect it in **Project → Settings → Git**. Until that is fixed, use `npm run deploy:vercel` for updates; a GitHub push alone will not deploy the project.

## Zed and Code0

Keep Zed as your editor. The currently documented Code0 extension requires VS Code; Zed's extension system does not install its VSIX. Open this same checkout in VS Code only for the required 3–5 real Code0 activities, install `frigga.code0`, sign in/select a working provider, and save actual prompts/results/independent checks in CODE0-ACTIVITY-LOG.md. If you will not use VS Code, request an approved alternative from the evaluator. Zed/Codex use by itself is not Code0 evidence.

## References

- [Code0 installation](https://www.frigga.cloud/docs/code0/install-and-connect)
- [Atlas Free cluster setup](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/)
- [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
- [Atlas driver connections](https://www.mongodb.com/docs/atlas/driver-connection/)
- [Atlas/Vercel networking](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/)
- [Vercel functions](https://vercel.com/docs/functions/quickstart)
