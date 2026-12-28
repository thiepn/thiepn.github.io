import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const HUB = 'https://thiepn.dev';
const accountClient = JSON.parse(fs.readFileSync('src/data/hub-account.json', 'utf8')).clientId;
const mime = (file: string) => file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.html') ? 'text/html' : file.endsWith('.json') ? 'application/json' : 'application/octet-stream';

for (const hashOnly of [false, true]) test(`returning to a fresh staged Home host (${hashOnly ? 'hash-only' : 'link'}) without an owner read`, async ({ page }) => {
  const requests: string[] = [];
  await page.addInitScript(client => localStorage.setItem(`thiepn:sso:${client}:manual-signout`, '1'), accountClient);
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    requests.push(url.href);
    if (url.origin !== HUB || url.pathname.startsWith('/library/')) return route.abort();
    let file = path.join(path.resolve('.cache/h16-hub'), url.pathname);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    return fs.existsSync(file) ? route.fulfill({ path: file, contentType: mime(file) }) : route.fulfill({ status: 404 });
  });
  await page.goto(HUB + '/home/#reading');
  await expect(page.locator('[data-account-dialog]')).toBeVisible();
  const library = page.locator('[data-private-library]:not([data-library-pilot])');
  await expect(library).toBeVisible();
  await page.locator('[data-action="close-account"]').click();
  await page.locator('.ws-nav a[href="/apps/"]').click();
  await expect(page).toHaveURL(HUB + '/apps/');
  await expect(page.locator('[data-reading-shell]')).toHaveCount(0);
  await page.locator('.ws-nav a[href="/?desk"]').click();
  await expect(page).toHaveURL(HUB + '/?desk');
  await page.locator('.ws-topbar [data-action=account]').click();
  if (hashOnly) {
    // Model an engine retaining the original Home document through History API navigation.
    await page.evaluate(() => { history.replaceState(null, '', '/home/'); location.hash = 'reading'; });
  } else await page.getByRole('link', { name: 'Open reading connection' }).click();
  await expect(page).toHaveURL(HUB + '/home/');
  await expect(library).toBeVisible();
  await expect(page.locator('[data-library-pilot]')).toHaveCount(0);
  await expect(page.locator('[data-library-items]')).toBeEmpty();
  expect(requests.some(url => url.includes('/library/hub/bridge'))).toBe(false);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});
