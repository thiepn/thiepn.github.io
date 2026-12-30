# Hub Native Notes V1 — N01–N05

Status: local-first foundation, native writing UI and qualified staged Account sync; not a production cutover.

## Architecture and scope
- My Desk owns /home/notes/ and renders the existing WorkspaceShell. No standalone Notes UI or iframe.
- Notes stores one record per note in the separate `thiepn-hub-notes-v1` IndexedDB database. Keys are prefixed with the existing guest or authenticated Hub owner namespace, never merged on account changes.
- Reuses the Notes engine's text record concepts (UUID, timestamps, lifecycle, revision), not its legacy UI or its session-bound direct-cloud API. Native category and local revision are explicit fields.
- Revision compare-and-set is atomic; stale edits stop rather than overwrite. The user can save a separate copy or export their text. A per-tab, per-owner local journal covers unsaved changes during reload. Browser storage is device-local, not a backup or encrypted vault.
- New notes, editing, focus, search by title/body/category, pinning, archive, trash/restore, Markdown import/export and word count. Trash is recoverable; no destructive permanent deletion. Content is plain text/Markdown, not rich-text HTML.
- The existing workspace worker precaches the native route and public build assets; cache matching ignores Origin variance on public static assets only. No private user API is cached.
- No additional service, database account, subscription, dependencies, or CI infrastructure.

## What remains
N03: implemented on the review branch with the backend staged, not provisioned. N04: explicitly authorized, dry-run/verified migration of legacy Notes and existing Hub quick notes; preserve source IDs, timestamps and lifecycle. N05: native quick capture and global search adapter, then qualified cutover. Existing Hub quick notes, Notes provider handoffs, existing task/calendar/document surfaces and standalone Notes remain unchanged. No live data migration or deployment is part of N01/N02/N03.

## Verification and rollback
Run root typecheck/validate, portal checks, production build, native Playwright suite and affected workspace regression suites. Validate guest/offline and owner isolation; production authenticated server sync is not claimed. Roll back by reverting this isolated change before deployment; retain the local Notes IndexedDB database and journal, do not erase user data. A future rollback after real use must keep read/export access before removing navigation.

## N03 — Account-backed per-note synchronization

The native module uses the existing managed Hub Account session and the current
Hub RPC transport. In production the existing `private.hub_workspace_owner`
gate derives the owner from the JWT, checks the registered Hub OAuth client,
active session, account restrictions/deletion requests, Hub connection and
permission grants. The new RPCs require `app_data.read` or both read and write;
there are no direct table grants, separate app credentials, owner parameters,
legacy Notes consent workarounds or service-role keys in the browser. Guest
notes never enter the cloud engine. Account switch/privacy lock aborts pending
network work and hides old-owner data. The existing Account offline identity
cache permits local work only for a previously verified unchanged credential.

Backend handoff: `supabase/staged/hub_native_notes_n03.sql` is intentionally
**not** an executable deployment migration. Account owns the canonical SQL
migration stream; after review and explicit deployment authorization, its
maintainer must adopt this exact staged SQL through that stream, verify the
live gate and grants, verify Account deletion/export inventory and free-tier
capacity, and then provision the RPCs before publishing the Hub client. Do
not run this file from Hub CI or against production during N03 qualification.
There is no new Supabase project, Worker, paid service or modification of the
standalone Notes backend.

### Sync contract

| RPC | Inputs | Result |
|---|---|---|
| list_thiepn_hub_native_notes | nullable UUID cursor | owner, up to 200 ordered note IDs and versions |
| read_thiepn_hub_native_note | note UUID | owner, note ID, version, full validated note |
| sync_thiepn_hub_native_note | note UUID, expected server version (0 for create), note payload | owner, ID, applied/conflict, version |

The browser maintains per-note **local revision** and separate durable
**server version** in an additive IndexedDB v2 metadata store. The row
version is never taken from the submitted note. Sync lists compact metadata
and reads only changed records; writes are one note at a time with server
compare-and-set. Identical retry after a lost response is idempotent.
No last-writer-wins overwrite: when independent devices edit the same baseline,
the remote note retains its ID and the local variant becomes a separate active
conflict copy with its text and category preserved. The copy and new baseline
commit in one IndexedDB transaction; the copy syncs like any new note.
A missing or regressed previously acknowledged server record stops sync;
no deleted cloud history is silently resurrected. No permanent note deletion
is exposed. Sync is debounced, retried on reconnect/focus and manually available;
visible-page polling is 60 seconds; local edits remain usable if unavailable.
Status distinguishes local persistence from confirmed cloud sync.

Capacity: 2 MiB UTF-8 per note body (existing limit), 10,000 records and 64 MiB
serialized data per account on the server. These are protective caps, not a
promise of unlimited free storage. Shared-project aggregate quotas still
require owner review. When unavailable or capped the local copy remains;
the user can export it.

### Qualification and release boundary

- Run `npm test`, typecheck, validation, production build, native Notes and
  Hub Account browser tests. The browser fixtures emulate server endpoints
  using synthetic accounts, not production.
- Run the staged SQL in a disposable PostgreSQL/WASM instance with the
  Account permission-gate contract fixture as documented at the top of
  `tests/sql/hub-native-notes-n03.mjs`. It verifies actual SQL DDL, role
  grants, per-owner access, CAS, idempotence, payload validation and FK
  deletion behavior; the production gate itself is an existing dependency
  and must be requalified by Account before release.
- To roll back **before deployment**, revert N03 on the review branch, retain
  IndexedDB v2 and its note store; a rollback to N01/N02 must retain the v2-compatible database
  opening code (an unmodified v1 client cannot open v2). Do not drop stored notes or sync metadata. After
  activation an authorized rollback must disable new sync calls while
  retaining local and server copies/export access; never drop the table as
  routine rollback.
- N04 live migration and N05 integration remain separate. No legacy Notes or
  Hub quick-note records were read, imported, written or moved in N03.

## N04 — Copy-only migration tooling (staged)

Native Notes includes an explicit import preview for the existing owner-scoped
Hub quick notes and exported standalone Notes JSON backups (format 1/database
1 and format 2/database 2–3). It categorizes each record as ready, already
present, conflict or unsupported; nothing is written during preview. Import
rechecks target records and receipts in one IndexedDB transaction and rechecks
the quick-note source before committing. IDs, text/Markdown, timestamps and
compatible lifecycle states are preserved; label names are flattened to a
category when they fit. Unsupported types, attached files, checklists,
reminders, incompatible records and collisions are not overwritten or
silently reduced. Original backups must be retained, including revision
history, label relationships, settings and presentation metadata. The source
app and workspace records are never altered by import.

Receipts are owner/device-local metadata. Repeat import does not overwrite
edits or recreate a rolled-back record. Rollback of the latest batch moves only
unchanged copies to recoverable Trash; subsequent edits and originals remain.
Cross-device receipt synchronization is not part of V1; stable source UUIDs
prevent same-ID duplication in cloud sync. Preview is limited to 64 MiB and
10,000 standalone notes; supported notes still obey N03 quotas. No live data
has been migrated.

## N05 — Native workspace integration (staged)

New Hub note captures from the quick-capture dialog, widgets and contextual
note form are written directly to the owner-scoped native repository. Task
capture and explicit existing external app handoffs are unchanged. A
session-scoped durable capture intent protects retries if saving the note
succeeds but clearing the separate workspace draft fails. Existing quick notes
remain readable and editable until an authorized retirement. The global
Search & actions palette searches native title, body and category, includes
archived notes, excludes Trash and opens a direct hash route offline. Recent
captures includes native notes and avoids displaying identical active imports
twice. Owner changes and privacy lock clear the native search cache; remote
sync uses the existing N03 transport and local writes remain offline-first.

Release boundary: retain standalone Notes, old Hub records, IndexedDB v2 and
staged N03 SQL until independently qualified. Do not apply production SQL,
import live data, merge or deploy from this package. Reverting these changes
does not delete native notes; preserve the additive stores and backups.

## Release qualification follow-up

- Home no longer opens a new native Notes database on entry. An existing
  database may be inspected locally; opening Notes, explicit search or capture
  can initialize the store. The repository and sync transport load on demand.
  The offline shell still precaches all generated chunks.
- Continue Working now projects native and legacy records together, preserves
  original-record open and note-to-task handoffs, and rehydrates after layout
  changes. The native palette result intentionally opens the writing route
  rather than the old quick-note form.
- Import canonicalizes UUID spelling (including related-record lookups), and
  invalid Date-range timestamps fail validation in both client and staged SQL.
  Cross-account captures recheck authority after asynchronous initialization
  and before clearing the workspace draft.
- No migration or live backend provisioning has occurred. Device-local
  qualification uses synthetic Account responses and disposable PostgreSQL;
  exact-head Development CI and independent Account owner qualification remain
  release gates. Do not merge, deploy or retire standalone Notes based on a
  local-only pass.

### Account and cross-browser qualification follow-up

- Exact Account source replay: Account PR #83, commit
  `762fed84f3887939491e7e67d372109cd06e27a6` (unmerged source snapshot,
  not an attestation of deployed Account SQL). The replay verifies the four
  original Git blob hashes before loading the Account fixture, workspace
  migration, connected-app session guard and original authorization suite.
  Only the disposable database-name assertion is adapted for PGlite. The
  actual authorization functions and staged Notes SQL are unchanged.
- Nine isolated integration groups passed, covering the original Account
  suite, owner isolation, grants/session revocation and expiry, invalid
  claims, direct-table and anonymous denial, idempotent writes, CAS conflict
  protection, invalid payloads, and owner-specific deletion cascade.
- Reproduce with a local checkout of the pinned Account source and a free
  local `@electric-sql/pglite` installation outside Hub:
  `ACCOUNT_SQL_ROOT=/absolute/path/to/account PGLITE_MODULE=/absolute/path/to/node_modules/@electric-sql/pglite/dist/index.js node tests/sql/hub-native-notes-account.mjs`.
  No hosted database, secrets, real Account identity or production write
  is used. This qualifies the staged integration against pinned source;
  independent verification of deployed authorization is not implied.
- Development CI run 52186308874 identified Firefox/WebKit offline reload
  and WebKit explicit search initialization failures. The follow-up tests
  confirm cache readiness, use a genuine loopback outage for Firefox/WebKit,
  wait for identity authority before explicit search, and independently test
  that passive database enumeration cannot block explicit search.
  All six targeted Chromium/Firefox cases passed locally. WebKit is still
  a required CI gate (local system libraries unavailable). Reading Pilot
  run 52186308974 passed; Library run 52186308869 was cancelled before tests.
  Exact-head Development, Reading Pilot and Library results must be checked
  after this update; no required check is waived.

### Production-compatible Account prerequisite and Library return qualification

- Read-only metadata inspection of the existing THIEPN Account project
  confirmed that the deployed `private.hub_workspace_owner(text)` function
  body is byte-for-byte identical to the pinned Account source used in the
  isolated integration replay. Its definer/search-path settings, required
  schema columns/types, configured active Hub OAuth client and callback
  match; neither anon nor authenticated can directly execute the gate.
  No user records, tokens or notes were queried. The native Notes table
  and all three public native Notes RPCs are absent, as intended. This
  confirms the deployed prerequisite without installing the staged SQL.
  All nine isolated integration groups passed again.
- On head `8ae873dd`, Reading Pilot run 52228759919 passed, Library run
  52228759894 passed 59/60 but failed Firefox return-to-Home. Its failure
  locator showed controlled-pilot markup, not the staged Library panel.
  Block service-worker registration only in the route-fulfilled paired
  Library fixture to prevent real-origin workers/cache bypassing the staged
  build; independent Studio offline tests retain normal workers.
- An additional isolated hash-only return reproduced a second failure on the
  previous build: the workspace popstate listener could close the dialog,
  replace the reading URL, and prevent fresh host initialization. The
  corrected hash handler reloads a detached host and the popstate listener
  defers reading intents to it. Both link and hash-only return tests passed
  in Chromium and Firefox (4/4) against the staged build, with no bridge
  load or service-worker registration. The full real-owner paired suite
  remains a required CI gate, including WebKit.
- No release authorization is implied. No deployment, Account provisioning,
  user data migration or standalone Notes retirement has occurred.

### WebKit CI instrumentation qualification

- Exact head `b8a83a5d`: Library run 52235112156 and Reading Pilot
  run 52235112153 passed. Development run 52235112136 reported 1,260
  passing, four skipped and two unexpected tests; both failures were
  WebKit native Notes IndexedDB initialization assertions.
- Reproduced both failures on Playwright WebKit 26.5 (v2311). Diagnostic
  inspection of the actual database catalogue showed the native Notes
  database present at schema version 2 despite the instance-level
  observer missing the open call. The repair observes the factory
  prototype and independently checks the actual database catalogue.
  The pending-enumeration case now also proves passive discovery is
  pending and that explicit search still initializes schema version 2.
- The corrected pair passed three consecutive repetitions in WebKit
  (6/6) and in Chromium (2/2); Astro typecheck reported zero errors and zero warnings.
  No application code, CI configuration or release requirements changed
  in this repair. Exact-head mandatory CI remains required.
