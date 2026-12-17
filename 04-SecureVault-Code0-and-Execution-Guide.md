# SecureVault MERN — Zed, Code0, Development, and Submission Guide

Prepared for Shivam · 16 December 2026

## 1. Can Code0 be installed in Zed?

Not directly as the supplied VS Code extension. Code0 is published as frigga.code0 for VS Code; Frigga's setup guide specifies VS Code 1.90.0 or newer. Zed extensions use a separate extension.toml-based model, so the Code0 VSIX is not a Zed extension. The checked official sources do not document a supported Zed edition. This is a compatibility conclusion from the two extension models, not a statement that nobody could ever build a bridge.

Practical workflow: keep Zed as your main editor and open the same Git checkout in VS Code for Code0 tasks. Save files before switching editors. Review diffs after agent changes and do not allow two agents/editors to rewrite the same files simultaneously. One checkout is enough; you do not need to keep copying the project between editors.

Using Codex in Zed or a terminal is useful, but it does not by itself prove use of Code0. The assessment explicitly names that extension. Code0 is used during development and is not included in the application runtime.

## 2. What is already done versus what you must do

This package contains specifications, an implementation prompt, and a workflow. It does not install Code0, create its account, implement or test the new app, create a public repository, or submit the assessment. Those statuses must be established through actual actions.

| Deliverable | Current status in this package |
|---|---|
| PRD and TRD | Written specifications |
| Codex master prompt | Ready to use with companion documents |
| Code0 setup instructions and tasks | Prepared; actual use pending |
| MERN application | To be implemented by the implementation run |
| Tests/screenshots/public repository | To be produced and verified |
| Submission | Human/external action pending |

## 3. Prepare the project and tools

1. Keep your original SecureVault unchanged. Create a separate securevault-mern folder/repository for the assessment. Reuse the idea freely; disclose reused source code and distinguish new work in the README. If the evaluator requires entirely fresh code, implement from the specifications rather than copying source.
2. Put all four Markdown documents from this package in that folder. The master prompt locates them by filename.
3. Install a supported Node 24 LTS patch and npm, Git, and either Docker with Compose or a usable MongoDB instance. The implementing agent should pin compatible versions and document alternatives. Do not install dependencies into the original project accidentally.
4. Install VS Code alongside Zed from https://code.visualstudio.com/download . You can retain Zed as the default editor.
5. Open the assessment folder in both editors. If the code command is on PATH, run `code .` from that folder; otherwise use VS Code's Open Folder menu. Do not open a parent directory containing unrelated private projects for indexing.

These are preparation steps, not a guarantee all packages are already installed. The generated application's README will provide the exact application-specific setup after implementation.

## 4. Install and connect Code0

1. In VS Code, open Extensions with Ctrl+Shift+X on Linux/Windows or Cmd+Shift+X on macOS.
2. Search for the exact identifier frigga.code0. Confirm it matches the assessment's Marketplace link: https://marketplace.visualstudio.com/items?itemName=frigga.code0 . Install CodeZero from that entry. The visible product name may appear as CodeZero/CodeZero AI IDE.
3. Alternatively, if VS Code's CLI is configured, use `code --install-extension frigga.code0`. Confirm installation in the Extensions panel; the command alone is not proof the extension is working.
4. Open CodeZero from the Activity Bar. Follow Sign in with Frigga and complete account/email verification if requested. Select the appropriate account/organization. Account sign-in and product access are separate; a valid account may still need a Code0 seat.
5. Select an available provider for agent-assisted tasks. For this project, use your already installed and authenticated Codex provider if it is offered and working. Confirm it can answer a harmless repository question. Do not paste API keys into prompts, screenshots, source files, or the README.
6. In Code0's Files view, add the intended local Git checkout to the graph and inspect indexing status. The Marketplace documents “Code Zero: Add a Repository to Your Team's Graph” and “Code Zero: Show Indexing Status”; labels may vary with the installed version. If the new repository has no commits, create an initial docs/scaffold commit so the tool has a branch to index. Use only the organization and repository you intend to expose to that workspace.
7. Ask it to describe the current project structure. Verify its answer against actual files. Record the installed version, provider, and date if visible.

Current official sources differ slightly: the Marketplace describes both configured-agent and OpenRouter provider options, while parts of the guide describe an existing coding agent as required. Prefer the installed extension's observed UI and current official troubleshooting. Do not assume a free route, subscription, seat, or provider is available until verified. An existing authenticated Codex provider is the intended route here.

If the repository has only documents initially, start with document-based architecture planning. Later checkpoints should run against the implemented source after saving/committing and refreshing the tool's index as needed. If the index reflects another branch or old files, verify the actual changed source before accepting recommendations.

## 5. Five Code0 activities to perform during development

Complete three to five real activities. These five are a recommended sequence, not prewritten claims of usage. Use synthetic data only. Code0 suggestions are hypotheses until independently verified.

### Activity 1 — Understand the architecture and migration

When: before or during scaffolding.

Prompt to send through Code0:

> Read the supplied SecureVault PRD and TRD and inspect this checkout. Identify the frontend, API, database, browser encryption, session, and ownership boundaries. If old SecureVault code is available, identify Next.js/Supabase assumptions that must change for MERN. Explain the smallest implementation structure. Distinguish files you inspected from suggestions. Do not claim features already work.

Independently verify: inspect named files/imports; ensure Express and MongoDB really exist in the proposed architecture; confirm caller-supplied userId is not treated as authentication.

Evidence: save the relevant response/plan or a redacted screenshot and the resulting scaffold commit. Outcome must state what you actually adopted or rejected.

### Activity 2 — MongoDB models and encrypted CRUD

When: backend model/API implementation.

Prompt:

> Trace User, Session, and VaultItem from validation to Mongoose. Review or help implement encrypted CRUD according to the TRD. Every item query must use the authenticated session owner, strict envelope validation, UUID uniqueness, and revision checks. Show how duplicate IDs and stale edits are handled. Explain what the server cannot validate because content is encrypted.

Independently verify: execute actual MongoDB CRUD tests; inspect a synthetic item record for ciphertext; restart the API and confirm persistence; test duplicate UUID and stale revision.

Evidence: response excerpt, exact test commands/results, files, commit, and a safe DB inspection note with no real secrets.

### Activity 3 — Authentication and authorization review

When: sessions and protected endpoints are wired.

Prompt:

> Review registration, login, auth params, cookies, logout, session expiry, Origin checks, and vault ownership. Attempt to explain an attack where user B sends user A's UUID or a forged userId. Identify specific code paths and propose tests. Distinguish server authentication from browser key verification. Do not assume encryption replaces authorization.

Independently verify: create two test accounts; confirm B cannot read, update, or delete A's entry; inspect cookie flags and expired-session behaviour; test logout token revocation and an untrusted Origin.

Evidence: actual findings, changes, failed-then-fixed tests if applicable, and final command output. If no defect is found, record a review with verified invariants rather than inventing a bug.

### Activity 4 — React lock lifecycle and UX

When: UI workflows work end to end.

Prompt:

> Inspect the React auth/vault state and sensitive forms. Help implement or review manual/idle lock, reload-to-locked behaviour, logout cleanup, clipboard errors, and async cancellation. Check whether a late fetch/decryption can repopulate plaintext after lock. Review accessible dialogs and empty/error states. Keep the design within the PRD.

Independently verify: use browser developer tools and tests to check storage; lock during a pending operation; reload; test background-tab return, mobile width, keyboard navigation, and clipboard failure. Do not publish screenshots containing real credentials.

Evidence: reviewed component diff, test results, and a synthetic-data screenshot if useful.

### Activity 5 — Test gaps and refactoring

When: before final documentation and submission.

Prompt:

> Compare the PRD P0 requirements and TRD T-01–T-16 against implemented code and existing test results. Identify untested important behaviours, duplicated code worth simplifying, and inaccurate README claims. Help close the gaps without expanding scope. Do not mark an unrun test as passed or a pending Code0 activity as complete.

Independently verify: run lint, typecheck, tests, E2E, build, and production smoke checks yourself; inspect the diff; update the traceability and limitations from actual results.

Evidence: exact commands/results and the final diff/commit. Record suggestions you intentionally declined and why, where relevant.

## 6. Activity-log template

Copy this into docs/CODE0-ACTIVITY-LOG.md for each task. Never fill unperformed activities with past-tense claims.

```markdown
### Activity N — [Specific task]
Status: Pending / Completed / Blocked
Date/time and timezone:
Code0 version and provider, if visible:
Goal and relevant files:
Prompt used:
What Code0 actually suggested or helped produce:
What I accepted, changed, or rejected:
What I independently verified:
Exact command/manual check and actual result:
Final outcome:
Commit or file references:
Evidence path (or explicitly unavailable):
```

Suggested evidence names: docs/code0-evidence/01-architecture.md, 02-mongo-crud.md, 03-auth-review.md, 04-lock-ux.md, and 05-test-review.md. Screenshots are optional supporting evidence; the email specifically requires the explanation of help, independent verification, and outcome. A screenshot without those details is insufficient documentation.

Distinguish Code0-assisted tasks from work performed independently by Codex. If a provider inside Code0 executed the change, explain both roles accurately: Code0 supplied context/workflow, the selected provider generated or edited code, and you independently verified it.

## 7. Start and manage the Codex implementation run

1. Open the assessment folder and attach all specification documents.
2. Start Code0 and select the working Codex provider, or run Codex separately while reserving Code0 checkpoints.
3. Paste the master prompt from the companion file. It directs actual implementation rather than planning only.
4. Read its destination/scope report and verify it is preserving your old repository.
5. At the milestones above, perform Code0 tasks and save evidence as it happens. Review every generated diff; do not have competing agents mutate the same checkout simultaneously.
6. Supply environment access when truly needed. A missing MongoDB instance cannot be replaced with fake persistence. A missing Code0 seat cannot be replaced with fabricated usage.
7. Follow the generated README's tested commands. The TRD defines the root command contract, but those commands become real only after implementation.
8. Before submission, ask Codex to compare every P0 and email requirement against actual evidence, including all manual gates.

After implementation, the intended run sequence is: npm ci → configure the local .env from the example → npm run db:up → npm run dev. The generated README must name the actual .env file location. Run lint, typecheck, test, E2E, and build separately, then test the production server with APP_ORIGIN matching its own URL. Configure Atlas/manual MongoDB instead if Docker is unavailable. Do not use this intended sequence as evidence it already ran.

## 8. A realistic 72-hour plan

The clock starts at the actual email receipt, not at the time these documents were generated. Receipt time is unknown. Calculate your actual remaining time first. The schedule below is relative to receipt and must be compressed if you started later.

| Hours after receipt | Target |
|---|---|
| 0–4 | Scope, separate repo, tools, Code0 setup and architecture activity |
| 4–18 | Shared schemas, crypto, MongoDB models, authentication, encrypted CRUD; Code0 model/auth activities |
| 18–34 | React workflows, search/generator, lock lifecycle and error states; Code0 UI activity |
| 34–48 | Integration/E2E tests, security boundaries, persistence and production smoke |
| 48–58 | Fix defects, final Code0 test/refactor activity, README and walkthrough |
| 58–64 | Actual screenshots/recording, public repository check, optional deployment |
| 64–68 | Fresh-install rehearsal, explain-back, final review and submission |
| 68–72 | Buffer for access, CI, documentation, or submission problems |

If time becomes tight, cut P1 polish first. Preserve functional MERN persistence, ownership, validation, major workflow tests, honest Code0 documentation, and all README requirements. Do not remove required safeguards while retaining a “secure vault” claim.

## 9. Final repository and demo checklist

- [ ] Public repository URL works in an incognito window.
- [ ] README clearly discloses any old code reused and what changed.
- [ ] All four MERN technologies are part of the running application.
- [ ] Fresh clone and npm ci work from the committed lockfile.
- [ ] Environment examples contain placeholders; actual .env and credentials are ignored.
- [ ] Registration/login, both entry types, search/filter, generator, edit/delete, reload/unlock, and logout work.
- [ ] Actual MongoDB persistence survives API restart.
- [ ] Two-user access tests and production build pass.
- [ ] Actual test commands/results and known limitations are documented.
- [ ] Three to five Code0 activities include assistance, independent verification, and real outcomes.
- [ ] Screenshot paths/demo links resolve; all data is synthetic.
- [ ] README covers all nine requested topics.
- [ ] No fake badges, unfinished settings, dead buttons, exposed credentials, or unsupported security claims.
- [ ] Shivam can explain the implementation and important trade-offs.
- [ ] Optional deployed app uses HTTPS and correct same-origin/cookie configuration.
- [ ] Submission destination is known; the email's [Email / Submission Link] placeholder is not an actual destination.
- [ ] Submission is sent before the actual 72-hour deadline and its acknowledgement is retained.

Suggested short demo: register → generate/save a password → add a note → search/filter → edit → lock/unlock → reload/unlock → delete → logout/login. Briefly show MongoDB contains ciphertext and describe the ownership test result. Avoid real account passwords or personal vault content.

## 10. Explain-back preparation

Answer these in your own words, then check the source:

1. What happens from clicking Save until the item appears in MongoDB?
2. Why does encrypting content not replace API authentication/authorization?
3. What can the server see, and what does it never receive?
4. Why are the authentication and vault derivations separate?
5. What is an IV, why must it be fresh, and what does AAD bind?
6. Why is a credential Argon2id-hashed but a random session token SHA-256-hashed?
7. Why is a valid session different from an unlocked vault?
8. How do you stop late async results from restoring plaintext after lock?
9. Why does search run locally? What happens for a very large vault?
10. How do revisions prevent lost edits?
11. What did Code0 suggest that you changed or rejected, and how did you verify the final result?
12. Which security and product limitations remain?

The implementation walkthrough should explain these against actual files, not just repeat conceptual answers.

## 11. Troubleshooting and submission draft

Code0 not visible: confirm exact extension ID, reload VS Code, and inspect its installed state. An installed extension in a remote workspace may need to run in that workspace's extension host. Follow current official troubleshooting instead of moving credentials around.

Sign-in or seat blocked: capture the nonsensitive error and request assessment-specific access from the evaluator through the original communication channel. Do not claim you used it successfully. A plain prepared request is: “I installed frigga.code0 in VS Code and can sign in, but [actual error] prevents repository/agent access. Could you confirm the access required for candidates?” Sending this is your action, not automatic.

Provider unresponsive: verify the provider is authenticated and available to VS Code's environment. Restarting VS Code after PATH changes may be needed. The Marketplace and guides vary by version; use actual UI and official support. Do not assume having ChatGPT open automatically signs in a local agent.

Database unavailable: verify the compose service or Mongo URI, network access, and credentials. Do not commit a URI containing a password and do not replace MongoDB with local arrays.

Submission draft to customize only after actual completion:

```text
Subject: Software Developer Intern Assessment — Shivam — SecureVault MERN

Dear Frigga Cloud Team,

Please find my SecureVault MERN assessment submission:

Public GitHub repository: [actual URL]
Optional live demo or recording: [actual URL, or remove this line]

SecureVault is a browser-encrypted password and secure-notes application
built with MongoDB, Express.js, React.js, and Node.js. The README contains
setup instructions, architecture, tests, screenshots/demo, limitations,
and my actual Code0-assisted development activities and independent checks.

[If applicable: The idea and specified components originated in my earlier
SecureVault project; the README identifies reused code and new assessment work.]

Thank you for the opportunity.
Shivam
```

Do not send placeholders or this draft before checking the real public link and final evidence.

## 12. Official references checked 16 December 2026

- Code0 Marketplace: https://marketplace.visualstudio.com/items?itemName=frigga.code0
- Code0 install/account access: https://www.frigga.cloud/docs/code0/install-and-connect
- Code0 overview: https://www.frigga.cloud/docs/code0
- Code0 troubleshooting: https://www.frigga.cloud/docs/code0/troubleshooting
- Zed extension format: https://zed.dev/docs/extensions/developing-extensions
- VS Code CLI: https://code.visualstudio.com/docs/configure/command-line

The recommended development activities, schedule, and verification checks are this project's plan. They are not claims that Frigga prescribes those exact prompts or has approved this implementation.
