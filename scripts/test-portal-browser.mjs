import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const origin = process.env.PORTAL_TEST_ORIGIN ?? 'http://localhost:4195';
assert(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
try {
  // Check account navigation without contacting the identity provider.
  {
    const context = await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    await context.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(origin+'/account/',{waitUntil:'domcontentloaded'});
    const links = page.locator('.account-destinations a');
    await links.first().waitFor();
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))),
      ['/?desk','/home/settings/','https://account.thiepn.dev/']);
    const panel = await page.locator('[data-hub-account]').elementHandle();
    await page.getByRole('tab',{name:'Connections',exact:true}).click();
    await page.locator('a[href="/home/connections/"]').waitFor();
    await page.waitForFunction(node => node.isConnected, panel);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
    await page.getByRole('tab',{name:'Settings',exact:true}).click();
    const reset = page.getByRole('button',{name:'Reset local preferences',exact:true});
    await reset.click();
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    await reset.waitFor();
    await context.close();
    console.log('Account links, session control reuse and reset cancellation passed');
  }
  // Synthetic, isolated local records exercise context persistence and exact document resume.
  {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>localStorage.getItem('thiepn_hub_v1_state'));
    await page.evaluate(()=>{
      const key='thiepn_hub_v1_state';
      const state=JSON.parse(localStorage.getItem(key));
      const now=new Date().toISOString();
      state.workspaces=['Alpha','Beta'].map(name=>({
        id:name,name,purpose:'research',description:'',appIds:['notes'],links:[],flowIds:[],
        archived:false,createdAt:now,updatedAt:now
      }));
      state.localDocuments=state.workspaces.map(({id})=>({
        id:'d'+id,title:'Draft '+id,content:'Content '+id,summary:'Draft',tags:[],workspaceId:id,
        ownerScope:'local-guest',createdAt:now,updatedAt:now,revisions:[]
      }));
      state.pinnedAppIds=['notes'];
      state.favoriteAppIds=['gomoku'];
      localStorage.setItem(key,JSON.stringify(state));
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.getByText('Suggested apps',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Beta',exact:true}).click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('thiepn_hub_v1_state')).activeWorkspaceId==='Beta');
    await page.reload({waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Beta',pressed:true,exact:true}).waitFor();
    assert.equal(await page.getByText('Suggested apps',{exact:true}).count(),0);
    assert.equal(await page.getByText('Draft Alpha',{exact:true}).count(),0);
    const input=page.locator('#portal-hero-omnibox');
    await input.fill('+ Review findings');
    await input.press('Enter');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('thiepn_hub_v1_state')).plannerTasks.some(
      task=>task.title==='Review findings' && task.workspaceId==='Beta'));
    await page.getByText('Draft Beta',{exact:true}).first().click();
    await page.waitForFunction(()=>location.pathname.startsWith('/documents') &&
      [...document.querySelectorAll('textarea')].some(el=>el.value==='Content Beta'));
    await context.close();
    console.log('Suggestions, workspace capture and exact document resume passed');
  }
  // Delay ranking until after Enter. Never fall through to a web search.
  {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    let release;
    const ready = new Promise(resolve=>{ release=resolve; });
    await page.route('**/portal-assets/search-*.js', async route=>{
      await ready;
      await route.continue();
    });
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    const input = page.locator('#portal-hero-omnibox');
    const requested = page.waitForRequest('**/portal-assets/search-*.js');
    try {
      await input.fill('> dark');
      await requested;
      await input.press('Enter');
    } finally { release(); }
    await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
    assert.equal(context.pages().length,1);
    await context.close();
    console.log('Delayed command preserved');
  }
  // Pause the entry to exercise real interactions before the full launcher mounts.
  {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    let resume;
    const entry = new Promise(resolve=>{ resume=resolve; });
    await page.route('**/portal-assets/index-*.js', async route=>{
      await entry;
      await route.continue();
    });
    try {
      await page.goto(origin,{waitUntil:'commit'});
      await page.locator('#early-search').fill('Notes');
      assert.equal(await page.locator('#early-hub a').last().getAttribute('href'),'/portal/apps/');
    } finally { resume(); }
    await page.waitForFunction(()=>document.querySelector('[role=dialog] input')?.value==='Notes');
    assert.equal(await page.locator('#early-hub').count(),0);
    await context.close();
    console.log('Early search preserved');
  }
  for (const blocked of [true,false]) {
    const context = await browser.newContext({serviceWorkers:'block'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(deny=>{
      if (deny) {
        Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}});
      } else {
        // Fill a real isolated Chromium quota. The only expendable entry is the live cache.
        localStorage.setItem('keep','user data');
        localStorage.setItem('thiepn_portal_live_cache_v1',' '.repeat(256*1024));
        for (let size=1024*1024;size>=1024;size/=2) {
          try {
            while (localStorage.length<64) localStorage.setItem('fill'+localStorage.length,'x'.repeat(size));
          } catch (e) { if(e.name!=='QuotaExceededError') throw e; }
        }
      }
    },blocked);
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#hub-main').waitFor();
    if (blocked) {
      await page.getByText(/Cannot save changes/).waitFor();
    } else {
      await page.waitForFunction(()=>localStorage.getItem('thiepn_hub_v1_state'));
      assert.equal(await page.evaluate(()=>localStorage.getItem('keep')),'user data');
      assert.notEqual(await page.evaluate(()=>localStorage.getItem('thiepn_portal_live_cache_v1')?.length),256*1024);
      assert.equal(await page.locator('[role=alert]').count(),0);
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(blocked?'Blocked storage handled':'Full quota recovered');
  }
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
    assert.equal(await page.locator('#portal-launchpad-heading + [role=tablist] [role=tab] .cue[aria-hidden=true]').count(),3);
    if(width===390) {
      await page.getByRole('button',{name:'Search web, @bangs, calc, apps...'}).click();
      const search=page.getByRole('dialog').locator('input').first();
      await search.fill('> dark');
      await page.getByRole('dialog').getByText(/Appearance: Dark/i).first().waitFor();
      await search.press('ArrowDown');
      await search.press('Enter');
      await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
      await page.getByRole('button',{name:'Search web, @bangs, calc, apps...'}).click();
      await search.fill('Notes');
      await page.getByRole('dialog').getByText('Notes',{exact:true}).first().waitFor();
      await search.press('Escape');
      await page.getByRole('dialog').waitFor({state:'hidden'});
      await page.getByRole('link',{name:'My Desk',exact:true}).click();
      const tools = page.getByRole('button',{name:'Quick tools',exact:true});
      await tools.waitFor();
      assert((await tools.boundingBox()).y < 400);
      await tools.click();
      await page.waitForFunction(()=>document.activeElement?.id==='desk-tools');
      assert.equal(await page.locator('#desk-tools nav a').count(),7);
      await page.locator('[aria-controls=desk-content]').click();
      await page.waitForFunction(()=>document.activeElement?.id==='desk-content' && scrollY===0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    }
    if(width===1280){
      assert.equal(await page.locator('.hub-lenses a .cue[aria-hidden=true]').count(),4);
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
      assert.equal(page.url(),origin+'/?mode=focus');
      await page.goto(origin+'/apps/',{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('[data-hub-slug]').count(),14);
    }
    await context.setOffline(true);
    await page.close();
    const cold=await context.newPage();
    const response=await cold.goto(origin,{waitUntil:'domcontentloaded'});
    assert(response.ok() && response.fromServiceWorker());
    await cold.locator('#hub-main').waitFor({timeout:10000});
    const box = cold.locator('#portal-hero-omnibox');
    if (width === 1280) {
      await box.fill('#missingprivate123');
      await cold.getByText(/No matching applications, sites/).waitFor({timeout:5000});
      await box.press('Enter');
      await box.press('Shift+Enter');
      assert.equal(context.pages().length,1);
      assert.equal(cold.url(),origin+'/');
      await box.fill('= 125 * 1.08');
      await cold.getByText('= 135',{exact:true}).waitFor({timeout:5000});
    }
    assert.deepEqual(errors,[]);
    console.log(width,'offline portal ready');
    await context.close();
  }
} finally { await browser.close(); }
