# THIEPN Ultimate 3.1.2 · Local release candidate

## Build and hosting

Use Node 24 as configured by the canonical Pages workflow. From the repository root run `npm ci`, `npm run validate`, `npm run typecheck`, `npm test` and `npm run build`. The build installs the portal lockfile, type-checks it, runs its tests, builds the Vite shell and builds Astro. Only the root dist directory is a Pages artifact. The postbuild step rejects route collisions, adds portal assets and creates one workspace service worker. For a local check serve dist at http://localhost:4195 and run `node scripts/test-portal-browser.mjs` with Playwright Chromium installed or CHROMIUM_PATH set.

Run `npm run perf:budget`, `npm run hub:qualify`, `npm run test:hub-release` and `npm run test:hub-smoke` before release. The repository test counts script tags and omits module preloads. On the local build the entry measured 99.8 KiB gzip, with about 208 KiB including module preloads. This exceeds 120 KiB for the combined payload. Keep the existing budget. Secondary routes and dialogs load on demand.

The account-sync release profile and owner authorization gates remain unchanged. Production requires explicit authorization for main push Quality and owner dispatch for the same SHA. Verify the served hashes after deployment. No live authentication or private user data is needed for the local smoke test.

## Ownership and routes

The React launcher owns /. The existing Astro workspace at /home/ owns sign-in, sync, account-separated IndexedDB, local recovery, drafts and documents. The portal links there and to /home/documents/ and /home/settings/. Existing root focus, today and reading links forward to /home/. The portal stores device-only records in thiepn_hub_v1_state. Portal JSON and workspace JSON are separate backup formats. Do not copy tokens or workspace data into the portal store. Portal documents and My Desk records do not sync through THIEPN Account.

Astro retains /apps/, /directory/, /inbox/, /flows/, /about/, articles, catalogue, legal and public pages. The corresponding client views use /portal/ paths to survive refresh. Workspace selections use /workspaces?desk= with a local ID. The production launch manifest owns all 31 entries. Its presentation policy exposes 14 in the Hub. Resolve library to thiepn-library and tbc to the-bible-challenge without rewriting portable IDs.

## Portable data

The v1 code includes sites, collections, pins, feeds, topics, muted keywords, Read Later and selected preferences. Exclude workspace relationships, history, account data, documents, drafts and private productivity data. No list caps apply. Reject a payload above 65,536 UTF-8 bytes and use full portal JSON instead. Count metadata detects accidental omissions and does not authenticate a sender. Old codes can only merge. Review the counts and confirm before replacing. The merge retains local URL matches, remaps collisions and board references, and validates the whole state before applying it.

## External information

Pages uses HTTPS browser requests, bounded CORS feed reads, public fallback sources and local caches. Some publishers block CORS and regional coverage varies. No public Express endpoint is deployed. The optional server uses native TypeScript on Node 22.18+ or 24, with exact curated feed URLs checked before DNS and at each redirect, rate limits, bounded caches, timeouts and byte caps. Do not enable the proxy build flag on Pages.
