import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const origin = process.env.PORTAL_TEST_ORIGIN ?? 'http://127.0.0.1:4211';
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 1360, height: 850 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  const open = async () => {
    await page.getByRole('button', { name: 'Customize Portal', exact: true }).first().click();
    await page.locator('.studio-open').click();
    await page.locator('.studio-editor').waitFor();
  };
  const editor = page.locator('.studio-editor');
  const press = (name) => editor.getByRole('button', { name, exact: true }).click();
  const store = () => page.evaluate(() => JSON.parse(localStorage.thiepn_hub_v1_state).preferences.studio);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await open();
  await press('forest');
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'forest');
  assert.equal(await store(), undefined);
  await press('Undo');
  await page.waitForFunction(() => !document.documentElement.dataset.theme);
  await press('lavender');
  await page.keyboard.press('Escape');
  await editor.waitFor({ state: 'hidden' });
  assert.equal(await store(), undefined);
  await open();
  await press('forest');
  await press('Type');
  await editor.getByLabel('Typeface').selectOption('inter');
  await page.waitForFunction(async () => (await document.fonts.load('14px inter')).length > 0);
  await press('Layout');
  await editor.locator('fieldset select').first().selectOption('productivity');
  const rows = editor.locator('.studio-widget');
  const start = await rows.first().innerText();
  await rows.first().dragTo(rows.nth(1));
  assert.notEqual(await rows.first().innerText(), start);
  await press('Mobile');
  await editor.locator('fieldset select').first().selectOption('minimal');
  await press('Personal');
  await editor.getByLabel('Greeting').fill('Good to see you');
  await press('Wallpaper');
  const png = await page.screenshot({ clip: { x: 1, y: 1, width: 100, height: 100 } });
  await editor
    .locator('input[type=file]')
    .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: png });
  await editor.getByRole('button', { name: 'Delete', exact: true }).waitFor();
  await press('Profiles');
  await editor.getByLabel('Profile name').fill('Writing');
  await press('Save a copy');
  const [download] = await Promise.all([page.waitForEvent('download'), press('Export profile')]);
  await press('Reset profile');
  await editor.locator('input[type=file]').setInputFiles(await download.path());
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'forest');
  await press('Save');
  await page.waitForFunction(
    () => JSON.parse(localStorage.thiepn_hub_v1_state).preferences.studio?.base.theme === 'forest',
  );
  const saved = await store();
  assert.equal(saved.saved[0][0], 'Writing');
  assert.equal(saved.base.mobile.preset, 'minimal');
  assert.equal(saved.base.desktop.order[0], 'calendar');
  assert(saved.base.image.startsWith('data:image/jpeg;base64,'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText('Good to see you', { exact: true }).last().waitFor();
  assert((await page.locator('.studio-widgets details').count()) > 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => !document.querySelector('.studio-widgets details'));
  await open();
  for (const name of ['Appearance', 'Type', 'Wallpaper', 'Layout', 'Controls', 'Personal', 'Profiles']) {
    await press(name);
    assert(
      await editor.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.querySelector('.studio-body').scrollWidth <= el.clientWidth + 1,
      ),
      name,
    );
  }
  await page.keyboard.press('Escape');
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'forest');
  await page.waitForFunction(async () => (await document.fonts.load('14px inter')).length > 0);
  await open();
  assert.deepEqual(errors, []);
  console.log(
    'Studio preview, undo, discard, font, reorder, local wallpaper, profiles, mobile and offline passed',
  );
} finally {
  await browser.close();
}
