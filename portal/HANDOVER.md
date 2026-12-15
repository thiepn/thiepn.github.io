# THIEPN Ultimate 3.2.0 · Local release candidate

## V3.2 checks

Read the application-version meta tag on / for the portal version. Verify the SHA separately against the Pages artifact. The account security profile ID is independent of the portal version.

Run `scripts/test-studio-browser.mjs` with Node against the same local build as the portal browser test. Check `> studio`, preview, undo and redo across scopes, discard, and offline reload. Customize Portal → Arrange favorites edits the global order on touch and keyboard. It is unavailable inside scoped launchers and when locked. Studio profiles are included in full portal JSON. Preferences resets leave profiles, boards, feeds, scratchpad, privacy choices and reading lists intact. See [Studio](STUDIO.md).

## Build and hosting

Use Node 24 as configured by the canonical Pages workflow. From the repository root run `npm ci`, `npm run validate`, `npm run typecheck`, `npm test` and `npm run build`. The build installs the portal lockfile, type-checks it, runs its tests, builds the Vite shell and builds Astro. Only the root dist directory is a Pages artifact. The postbuild step rejects route collisions, adds portal assets and creates one workspace service worker. For a local check serve dist at http://localhost:4195 and run `node scripts/test-portal-browser.mjs` with Playwright Chromium installed or CHROMIUM_PATH set.

Run `npm run perf:budget`, `npm run hub:qualify`, `npm run test:hub-release` and `npm run test:hub-smoke` before release. The 120 KiB gzip gate counts inline scripts, entry points, preloads, transitive static dependencies and the largest active language. The original build used 208.8 KiB. The V3.2.0 local candidate peaks at 119.3 KiB across the tested startup graphs.

Run `node scripts/measure-portal.mjs dist` for the runtime budget check. It measures the browser's startup requests including dynamic imports during the observation window. It runs one warmup and five fresh Chromium contexts per width against a gzip loopback server. External origins and service workers are blocked for this comparison. The launcher DOM mark is when the main input and button exist. First contentful paint and this mark do not measure interaction latency on physical phones.

The existing service worker separately caches the full offline shell, including secondary chunks. For upgrade verification run `node scripts/test-portal-update.mjs /path/to/previous/dist`. The retiring worker controls its open tabs until they close. Allow installation and activation to complete before testing new offline features. Use isolated browser profiles and synthetic records.

The portal Vite build uses Preact compatibility aliases for React components and Lucide. React DOM was removed. The language preload and application bootstrap select the stored language. Keep the three language chunk names aligned with the performance audit. Workspace bundles, portable transfer logic, dialogs and secondary views are loaded on demand. The full launch manifest stays in Astro. Vite projects only approved destinations into the portal.

The account-sync release profile and owner authorization gates remain unchanged. Production requires explicit authorization for main push Quality and owner dispatch for the same SHA. Verify the served hashes after deployment. No live authentication or private user data is needed for the local smoke test.

## Ownership and routes

The portal launcher owns /. The existing Astro workspace at /?desk owns sign-in, sync, account-separated IndexedDB, local recovery, drafts and documents. The portal links there and to /home/documents/ and /home/settings/. Existing root focus, today and reading links forward to the workspace. /home/ remains a compatibility entry point. The portal stores device-only records in thiepn_hub_v1_state. Portal JSON and workspace JSON are separate backup formats. Do not copy tokens or workspace data into the portal store. Portal documents and My Desk records do not sync through THIEPN Account.

Astro retains /apps/, /directory/, /inbox/, /flows/, /about/, articles, catalogue, legal and public pages. The corresponding client views use /portal/ paths to survive refresh. Workspace selections use /workspaces?desk= with a local ID. The production launch manifest owns all 31 entries. Its presentation policy exposes 14 in the Hub. Resolve library to thiepn-library and tbc to the-bible-challenge without rewriting portable IDs.

## Portable data

The v1 code includes sites, collections, pins, feeds, topics, muted keywords, Read Later and selected preferences. Exclude workspace relationships, history, account data, documents, drafts and private productivity data. No list caps apply. Reject a payload above 65,536 UTF-8 bytes and use full portal JSON instead. Count metadata detects accidental omissions and does not authenticate a sender. Old codes can only merge. Review the counts and confirm before replacing. The merge retains local URL matches, remaps collisions and board references, and validates the whole state before applying it.

## External information

Pages uses HTTPS browser requests, bounded CORS feed reads, public fallback sources and local caches. Some publishers block CORS and regional coverage varies. No public Express endpoint is deployed. The optional server uses native TypeScript on Node 22.18+ or 24, with exact curated feed URLs checked before DNS and at each redirect, rate limits, bounded caches, timeouts and byte caps. Do not enable the proxy build flag on Pages.
