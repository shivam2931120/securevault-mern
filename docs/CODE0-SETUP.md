# Code0 setup and assessment activities

Use Zed for editing and VS Code for the required Code0 work, opening the same `/home/shivam/securevault-mern` checkout. Application deployment does not depend on either editor.

## Workstation installation status

Installed 18 December 2026: official VS Code 1.151.0 archive (Microsoft SHA-256 verified), frigga.code0 2.3.4 (CLI installation and listing verified), Codex CLI 0.178.0 (ChatGPT login status verified). VS Code lives at `/home/shivam/.local/opt/vscode`, with launcher `/home/shivam/.local/bin/code`.

Ubuntu initially refused to launch because the SUID sandbox helper is not root-owned. The user completed the one-time repair; the commands below are retained for troubleshooting reference. Do not share the password:

```sh
sudo chown root:root /home/shivam/.local/opt/vscode/chrome-sandbox
sudo chmod 4755 /home/shivam/.local/opt/vscode/chrome-sandbox
code /home/shivam/securevault-mern
```

This configures the official helper instead of disabling the sandbox. The user has since opened CodeZero and supplied one actual review with Codex selected. Sandbox helper ownership is now root:root / 4755; the launch blocker is resolved. Indexing state remains unconfirmed. See CODE0-ACTIVITY-LOG.md for the activity and remaining personal checks.

## Connect your account

1. Open VS Code with `code /home/shivam/securevault-mern` (or `/home/shivam/.local/bin/code` if your shell has not refreshed PATH). Trust this intended checkout if prompted.
2. Open **CodeZero** in the Activity Bar. Choose **Sign in with Frigga**, complete your own browser sign-in/email verification, and select your intended organization. Account access and a CodeZero seat are separate; record an actual access error if blocked.
3. Select **Codex** as provider. The existing Codex CLI is already authenticated with ChatGPT on this workstation. If the panel cannot detect it, restart VS Code from a terminal where `codex login status` succeeds. No new API key is necessary for this existing authenticated CLI route.
4. In CodeZero **Files**, use **+** to add only `/home/shivam/securevault-mern`; wait for indexing. The command palette also offers **Code Zero: Add a Repository to Your Team's Graph** and **Code Zero: Show Indexing Status**. Do not add the whole home directory.
5. Confirm the repository and provider appear. Installation alone does not complete a Code0 activity.

## Three actual activities — completed and evidenced

These three activities have now been performed and user-verified; the prompts below are retained for reproducibility. See the completed records in the matching sections of [CODE0-ACTIVITY-LOG.md](CODE0-ACTIVITY-LOG.md). Save the actual response or a redacted screenshot in `docs/code0-evidence/`. Existing Codex test results are context, not evidence that you personally ran a Code0 review.

### 1. Architecture — log Activity 1

> Review the tracked source of this SecureVault MERN checkout. Do not read .env files or credential files. Trace registration, login, local unlock and one entry Save from React through Express to MongoDB. Explain the two salts, session ownership, browser encryption and modal save response. Cite the exact files you inspected. Compare docs/PRD.md, docs/TRD.md and docs/COMPLIANCE-AUDIT.md. Report findings without changing files or claiming tests ran.

Independent check: open the cited files and follow the calls yourself. Explain why a valid server session does not unlock the AES key and why ciphertext still needs ownership checks. Record suggestions accepted/rejected and your observed outcome.

### 2. MongoDB models and encrypted CRUD — log Activity 2

> Review the tracked MongoDB models and encrypted CRUD implementation. Check session ownership, strict validation, UUID uniqueness, atomic revision conflicts, and recovery after a lost create response. Explain what the server can and cannot validate inside ciphertext. Cite inspected files and report concrete findings. Do not read environment or credential files, change code, or claim tests ran.

Independent check in the repository terminal:

```sh
export PATH=/home/shivam/.local/node24/bin:$PATH
npm run db:up
npm test -- tests/api.test.ts
```

Shivam supplied a screenshot showing all 9 tests passed, including the new direct-model validation regression. See the actual activity evidence for provenance and results.

### 3. UX/lock lifecycle — log Activity 3

> Review the tracked React vault context, entry modal, shared entry form and existing browser tests. Do not read credentials or edit files. Check successful save/cancel/Escape, focus restoration, failed saves, manual/idle/cross-tab lock, and late async completion. Compare P-04/P-07/P-10 and T-10/T-11. Explain how secrets are removed from rendered state and which limitations remain. Cite source and recommend only necessary changes.

Stop any local dev server using ports 4000/5173, then independently run:

```sh
export PATH=/home/shivam/.local/node24/bin:$PATH
npm run db:up
npm run test:e2e
```

Use a new synthetic account at https://securevault-mern.vercel.app for a manual modal/cancel/save/lock/reload/unlock walkthrough. Record actual results. Do not capture your real vault or master password.

For every activity record date/time, visible extension version/provider, actual prompt, help received, accepted/changed/rejected suggestions, files/commit, independent command/manual result, outcome and evidence path. A review can be a valid outcome without a code change; describe it honestly.

## Sources

Official setup and account/provider workflow: [Frigga install and connect](https://www.frigga.cloud/docs/code0/install-and-connect). Extension identity, repository commands and provider options: [frigga.code0 Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0). VS Code Linux distribution: [Microsoft installation documentation](https://code.visualstudio.com/docs/setup/linux). Checked 18 December 2026; actual installed UI remains the authority for visible labels.
