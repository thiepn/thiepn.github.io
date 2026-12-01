# THIEPN CI Lite

## Active routing

- Development CI: every PR update and explicit manual dispatch, read-only exact checkout, full source/type/unit/build checks once, selected current Playwright specs in Chromium, Firefox and WebKit. Unknown changes, shared runtime, auth, synchronization, migrations, CI/dependency changes and missing mappings select the full suite. PR evidence never authorizes production.
- Quality: retain the original full exact-main push Quality workflow, source/security and release checks, scale checks and production authorization contract. The existing eight public integration test files run once in a separate Node 24 job within Quality. Their ordinary unit coverage remains included in Development CI under Node 22. Node 24 compatibility is required on main; no private owner suite is enabled or claimed.
- Deploy: existing manual owner approval and exact-main push Quality authorization are unchanged. Existing live smoke remains.
- Device Library: paired owner suite retains its immutable owner checkout, main-push coverage and manual dispatch, with conservative relevant/shared PR path filters. Reading-pilot, private/manual recovery, maintenance and production health workflows retain their existing purpose and triggers.
- The three former shadow workflows no longer run automatically. They remain historical/manual diagnostic definitions, not a way to qualify a modern candidate. Their old fixed-source guards intentionally fail closed on changed source. Historical replay uses the original revision 210da4e8bdfb00a8218a6f021ad244c4e8bda858; do not claim these old workflows as current release qualification.

## Development evidence

The selector uses the actual PR base and tested merge SHA, not CI-01's fixed inventory. It discovers all tracked current browser specifications and the base suite in a disposable local Git worktree. Current discovery must contain every base identity. New identities default to required pass; missing/duplicate/extra execution, retries, unexpected failure and unapproved skips fail closed. The four documented historical skip reasons are the only exceptions; the historical baseline itself is unchanged. Planned files are intersected with actual discovery, then independently discovered and executed. If intentionally changing/removing coverage, explicitly review the change rather than editing the historical record or bypassing the gate.

The existing reviewed domain mapping is used for known paths, with a specific Directory route and search-entry mapping. New unfamiliar paths escalate; security-sensitive paths escalate even within a known domain. A new spec is included automatically. A Directory-only PR does not run Office browser or paired Library tests; a shared change is broader. Full suite execution in Development CI currently uses one runner for simplicity; no claim of improved full-suite wall time until measured.

Browser failures are printed with project, file, title and assertion message, and JSON plus test-results artifacts are retained. The successful summary is a feature/development result only. CI Lite does not manufacture screenshots; material UI work must capture and inspect actual rendered views as part of the task.

## Historical and current guard tests

CI-01 through CI-05 evidence and test sources remain preserved. Three tests that previously asserted old workflow triggers against the mutable checkout now read the exact old revision via git show, preserving their historical assertions. New CI Lite tests check current triggers, risk routing, additive discovery, execution parity and protected boundaries. Full history is fetched by Development CI. No historical pins or old test outcomes are rewritten.

## Verification and activation

The modernization itself changes CI, so it must run the full Development CI suite. Native selector tests cover Directory, Office, shared shell, auth, unknown paths, removed/new/failed/duplicate/skipped browser cases, and current workflow restrictions. A real narrow PR after authorized adoption provides the runtime benchmark; the fixture selector tests are not a claim that Directory has been executed in this PR. No new infrastructure or paid services.

Repository required-check settings have not been inspected or modified. If old shadow check names are required, the owner must explicitly approve a separate settings migration before merge. Existing PR branches (including Directory #217) retain their own old workflow files until updated from the reviewed CI Lite change. No merge or deploy is authorized by this PR. Rollback is a reviewable revert of this modernization; preserve old evidence in Git history.
