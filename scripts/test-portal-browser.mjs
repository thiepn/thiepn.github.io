import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const origin = process.env.PORTAL_TEST_ORIGIN ?? 'http://localhost:4195';
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
try {
  for (const width of [1280,390]) {
    const context = await browser.newContext({viewport:{width,height:820}});
    const errors = [];
    context.on('weberror', err=>errors.push(err.error().message));
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(origin, {waitUntil:'domcontentloaded'});
    await page.locator('#hub-main').waitFor();
    await page.waitForFunction(()=>navigator.serviceWorker.controller !== null);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(width===390) {
      await page.getByRole('button',{name:'Search web, @bangs, calc, apps...'}).click();
      const search=page.getByRole('dialog').locator('input').first();
      await search.fill('Notes');
      await page.getByRole('dialog').getByText('Notes',{exact:true}).first().waitFor();
      await search.press('Escape');
      await page.getByRole('dialog').waitFor({state:'hidden'});
    }
    if(width===1280){
      const input=page.locator('#hub-main input:visible').first();
      await input.fill('Notes');
      await page.getByText('Notes',{exact:true}).first().waitFor();
      await input.press('Escape');
      for (const name of ['Boards','My Desk','Suite']) {
        await page.getByRole('link',{name,exact:true}).first().click();
        await page.waitForFunction(()=>document.querySelector('#hub-main')?.innerText.length>60);
        console.log(name,page.url());
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>document.querySelector('#hub-main')?.innerText.length>60);
      }
      await page.goto(origin+'/?mode=focus',{waitUntil:'domcontentloaded'});
      await page.locator('[data-workspace]').waitFor();
      assert.equal(new URL(page.url()).pathname,'/home/');
      await page.goto(origin+'/apps/',{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('[data-hub-slug]').count(),14);
    }
    await context.setOffline(true);
    await page.close();
    const cold=await context.newPage();
    const response=await cold.goto(origin,{waitUntil:'domcontentloaded'});
    assert(response.ok() && response.fromServiceWorker());
    await cold.locator('#hub-main').waitFor({timeout:10000});
    assert.deepEqual(errors,[]);
    console.log(width,'offline portal ready');
    await context.close();
  }
} finally { await browser.close(); }
