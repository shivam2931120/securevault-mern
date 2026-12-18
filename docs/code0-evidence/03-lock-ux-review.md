# Code0 activity 3 — React lock lifecycle and entry modal

Shivam supplied a third actual CodeZero response on 18 December 2026. Exact execution time was not supplied. The known installed extension/provider setup is frigga.code0 2.3.4 with Codex. This document condenses the user-pasted response, not an exported command transcript. The response reported inspecting tracked working-tree files, observing two modified screenshots, without reading credentials/environment files, editing code or executing tests.

## Actual prompt

> Review the tracked React lock lifecycle and entry modal against docs/PRD.md and docs/TRD.md. Check manual/idle/cross-tab locking, reload, logout, late async results, draft/generator cleanup, clipboard errors, keyboard focus, and modal save/cancel behavior. Cite inspected files and concrete findings. Distinguish intentional limitations from defects. Do not read environment or credential files, change code, or claim tests ran.

## Assistance received

CodeZero confirmed the main manual/idle/cross-tab lock paths, reload-to-locked behavior, fresh local unlock parameters, logout cleanup/failure notice, native modal focus handling, explicit clipboard feedback, and generation-aware success handling. It cited api.ts, VaultContext.tsx, App.tsx, Auth.tsx, EntryForm.tsx, NewEntryDialog.tsx, Generator.tsx and browser/component test definitions.

Five concrete gaps:

1. A protected request's delayed 401 could dispatch session-expired after a newer login because API error notifications had no lifecycle guard.
2. Draft inputs and generator controls remained editable after Save captured its content, so later edits could be discarded when that save closed the modal.
3. Lock removed the focused controls without explicitly focusing the unlock field; pathname-based navigation focus did not handle lock transitions.
4. Recovery refresh could navigate after the form was locked or left because its continuation lacked mount/generation guards.
5. A peer receiving the lock event cleared state but did not show the draft/generator discard explanation.

Correctly identified intentional limits: clipboard contents remain; JavaScript physical memory erasure is not guaranteed; a sent write may still commit after local lock; server expiry/account changes are detected by requests/focus/polling rather than server push. Source coverage observations were not claimed as executed tests.

## Independent Codex follow-up, outside CodeZero

Accepted all five gaps after source inspection:

- API calls capture an authentication lifecycle counter. Lock/logout, authentication attempts and relevant unmounts invalidate prior error notifications. Current protected 401s still expire the session; older requests still reject to their callers without expiring newer state.
- Native disabled fieldsets cover entry fields and generator controls throughout Save/recovery processing. Dismissal during modal saving stays blocked; failed saves re-enable editing with the draft intact.
- Locked Auth focuses the password field on mount. Both local and received lock paths show the same discard notice without broadcast loops.
- Recovery navigation and detail/delete continuations check mounted state and generation. Follow-up inspection found the related case of leaving login during a pending response; auth/open/load now also check the originating form remains current before publishing plaintext or navigating.

Regression checks cover delayed old-session 401 after a new login, pending-save control disabling, mobile/desktop rendering, lock focus/peer notice, recovery after lock/navigation and an abandoned login. API/component coverage also distinguishes stale 401 suppression from genuine current-session expiry. Follow-up source commit: `a6e5f8d`. Results are recorded in TEST-REPORT; these executions belong to Codex, not CodeZero or Shivam.

## User-executed independent verification

Shivam supplied a terminal screenshot of `npm run db:up && npm test && npm run test:e2e` finishing with **16 passed (45.3 seconds)** and returning to the shell prompt. The && chain establishes that Mongo startup and npm test exited successfully before the browser suite ran. The screenshot does not show the unit-test summary/count or duration, so this document does not present them as directly observed user output. Codex’s own 21-test result remains separately attributed in TEST-REPORT.

The review and independent user verification complete activity 3. Three actual CodeZero activities now have evidence; personal explain-back and actual submission remain separate pending requirements.

The user's first attempted verification failed because local MongoDB was stopped (ECONNREFUSED on 127.0.0.1:27017); that failed attempt was not counted as passing verification. Codex restored the existing container/volume, made db:up wait for health, and independently observed 21 passing tests afterward. The user subsequently reran `npm run db:up && npm test && npm run test:e2e`, supplying the successful result described above.

After the Mongo prerequisite was restored, the subsequent user screenshot confirms the successful chain described above; the earlier failed attempt remains part of the debugging history.
