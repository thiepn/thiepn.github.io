# Hub Native Notes V1 — N01/N02

Status: local-first foundation and native writing UI; not a production cutover.

## Architecture and scope
- My Desk owns /home/notes/ and renders the existing WorkspaceShell. No standalone Notes UI or iframe.
- Notes stores one record per note in the separate `thiepn-hub-notes-v1` IndexedDB database. Keys are prefixed with the existing guest or authenticated Hub owner namespace, never merged on account changes.
- Reuses the Notes engine's text record concepts (UUID, timestamps, lifecycle, revision), not its legacy UI or its session-bound direct-cloud API. Native category and local revision are explicit fields.
- Revision compare-and-set is atomic; stale edits stop rather than overwrite. The user can save a separate copy or export their text. A per-tab, per-owner local journal covers unsaved changes during reload. Browser storage is device-local, not a backup or encrypted vault.
- New notes, editing, focus, search by title/body/category, pinning, archive, trash/restore, Markdown import/export and word count. Trash is recoverable; no destructive permanent deletion. Content is plain text/Markdown, not rich-text HTML.
- The existing workspace worker precaches the native route and public build assets; cache matching ignores Origin variance on public static assets only. No private user API is cached.
- No additional service, database account, subscription, dependencies, or CI infrastructure.

## What remains
N03: authenticated Notes backend adapter with managed Account authorization and sync/offline conflict policy. N04: explicitly authorized, dry-run/verified migration of legacy Notes and existing Hub quick notes; preserve source IDs, timestamps and lifecycle. N05: native quick capture and global search adapter, then qualified cutover. Existing Hub quick notes, Notes provider handoffs, existing task/calendar/document surfaces and standalone Notes remain unchanged. No live data migration or deployment is part of N01/N02.

## Verification and rollback
Run root typecheck/validate, portal checks, production build, native Playwright suite and affected workspace regression suites. Validate guest/offline and owner isolation; authenticated server sync is not claimed. Roll back by reverting this isolated change before deployment; retain the local Notes IndexedDB database and journal, do not erase user data. A future rollback after real use must keep read/export access before removing navigation.
