# THIEPN Ultimate 3.1.2

This package supplies the launcher for the parent Astro project. Use the repository root production build. See [HANDOVER.md](HANDOVER.md) for routes, local testing, storage boundaries and release checks.

For isolated development after installing the portal lockfile, run `npm run dev` here. The standalone Express process does not serve the canonical Astro workspace. Pages uses the root build and service worker.
