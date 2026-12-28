import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/hub-library', workers: 1, retries: 0, timeout: 20000,
  // These tests fulfill a staged build on the canonical origin. Do not let a
  // browser install a real-origin worker outside routing or cache live HTML.
  // Studio's separate offline reload tests exercise service workers normally.
  use: { headless: true, trace: 'off', serviceWorkers: 'block' },
  projects: ['chromium','firefox','webkit'].map(browserName => ({ name: browserName, use: { browserName: browserName as 'chromium' | 'firefox' | 'webkit', ...(browserName==='chromium'&&process.env.HUB_CHROMIUM_PATH?{launchOptions:{executablePath:process.env.HUB_CHROMIUM_PATH}}:{}) } }))
});
