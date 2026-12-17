# Stack verification

Implementation environment: Node 24.24.0, MongoDB 8.0.16 in Docker, exact npm dependency versions in package-lock.json. Compatibility was checked against official sources; install/type/build/API/browser evidence is in TEST-REPORT.md. A compatible version does not itself establish security or correctness.

- [Node release policy and LTS branches](https://nodejs.org/en/about/previous-releases): Node 24 remains an LTS branch; the requested major is pinned in .nvmrc and package engines.
- [Express 5 migration](https://expressjs.com/en/guide/migrating-5/): Express 5 requires Node 18 or later; named wildcard SPA fallback follows Express 5 syntax.
- [Vite 7 getting started](https://v7.vite.dev/guide/): Node 24 satisfies its supported modern Node baseline; React build actually executed.
- [Mongoose 9 migration](https://mongoosejs.com/docs/migrating_to_9.html) and [compatibility](https://mongoosejs.com/docs/compatibility.html): upgraded to patched Mongoose 9.13.6 after audit; no callback pre hooks or update pipelines are used. Driver connection and MongoDB 8 behavior were exercised.
- [Web Crypto AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams): 12-byte IV, AAD and explicit 128-bit tag; round-trip and tamper tests executed.
- [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): informs the supplied PBKDF2/Argon2id parameters. The combined demonstration protocol is a project design, not an OWASP-endorsed authentication protocol.

Registry audit was used to select patched package versions, then exact dependencies and the lockfile were committed. No automatic major-version upgrade is performed at runtime or deployment.
