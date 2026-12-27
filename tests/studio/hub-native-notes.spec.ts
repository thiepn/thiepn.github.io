import {test,expect} from '@playwright/test';
test.beforeEach(async({context})=>{
 await context.route('https://**/*',r=>r.abort());
});
test('write long notes, search, focus and lifecycle',async({page})=>{
 await page.goto('/home/notes/');
 await page.getByRole('button',{name:'+ New note'}).click();
 await page.getByRole('textbox',{name:'Note title'}).fill('Reflection');
 await page.getByPlaceholder('Add category').fill('Devotions');
 const text='A thought 한국어\n'.repeat(1100);
 await page.getByRole('textbox',{name:'Note body'}).fill(text);
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await page.getByRole('button',{name:'Focus writing'}).click();
 await expect(page.locator('[data-hub-notes]')).toHaveAttribute('data-focus','true');
 await page.keyboard.press('Escape');
 await page.reload();
 await page.getByRole('button',{name:/Reflection/}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue(text);
 await page.getByRole('button',{name:'Pin',exact:true}).click();
 await expect(page.getByRole('button',{name:'Unpin'})).toBeVisible();
 await page.getByRole('button',{name:'Archive',exact:true}).last().click();
 await page.locator('[data-hn-view=archive]').click();
 await page.getByRole('button',{name:/Reflection/}).click();
 await page.getByRole('button',{name:'Restore'}).click();
 await page.locator('[data-hn-view=active]').click();
 await page.getByRole('searchbox',{name:'Search notes'}).fill('한국어');
 await page.getByRole('button',{name:/Reflection/}).click();
 await page.getByRole('button',{name:'Trash',exact:true}).last().click();
 await page.locator('[data-hn-view=trash]').click();
 await page.getByRole('button',{name:/Reflection/}).click();
 await page.getByRole('button',{name:'Restore'}).click();
});
test('stale tab preserves both versions',async({page,context})=>{
 await page.goto('/home/notes/');await page.getByRole('button',{name:'+ New note'}).click();
 await page.getByRole('textbox',{name:'Note title'}).fill('Concurrent');
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 const other=await context.newPage();await other.goto('/home/notes/');await other.getByRole('button',{name:/Concurrent/}).click();
 await page.getByRole('textbox',{name:'Note body'}).fill('First writer');await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await other.getByRole('textbox',{name:'Note body'}).fill('Second writer');await expect(other.locator('[data-hn-recovery]')).toBeVisible();
 await other.getByRole('button',{name:'Save as separate note'}).click();
 await expect(other.locator('[data-hn-list] button')).toHaveCount(2);
 await expect(other.getByRole('textbox',{name:'Note body'})).toHaveValue('Second writer');
 await page.reload();await expect(page.locator('[data-hn-list] button')).toHaveCount(2);
});
test('offline reload and mobile writing',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/home/notes/');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await page.getByRole('button',{name:'+ New note'}).click();
 await page.getByRole('textbox',{name:'Note title'}).fill('Offline');
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await context.setOffline(true);await page.getByRole('textbox',{name:'Note body'}).fill('No network');
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await page.reload();await page.getByRole('button',{name:/Offline/}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('No network');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Focus writing'}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toBeVisible();
});
test('guest notes do not expose a different owner and hide on privacy lock',async({page})=>{
 await page.goto('/home/notes/');
 await page.getByRole('button',{name:'+ New note'}).click();
 await page.getByRole('textbox',{name:'Note title'}).fill('Guest note');
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await page.evaluate(async()=>{
  const request=indexedDB.open('thiepn-hub-notes-v1');
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  const id='30000000-0000-4000-8000-000000000003',now=Date.now();
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('notes','readwrite');tx.objectStore('notes').add({id,type:'text',title:'Private other owner',content:'private',category:'',createdAt:now,updatedAt:now,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1},'user:22222222-2222-4222-8222-222222222222:'+id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
  db.close();
 });
 await page.reload();
 await expect(page.locator('[data-hn-list] button')).toHaveCount(1);
 await page.getByRole('button',{name:/Guest note/}).click();
 await page.locator('[data-workspace]').evaluate(e=>e.setAttribute('data-calendar-private','true'));
 await expect(page.locator('[data-hn-layout]')).toBeHidden();
 await expect(page.getByRole('textbox',{name:'Note title',includeHidden:true})).toHaveValue('');
 await page.locator('[data-workspace]').evaluate(e=>e.setAttribute('data-calendar-private','false'));
 await expect(page.locator('[data-hn-list] button')).toHaveCount(1);
});
test('N01 database upgrade preserves saved notes',async({page})=>{
 const id='40000000-0000-4000-8000-000000000004';
 await page.addInitScript(id=>{
  // Open before module boot and hold the v1 upgrade transaction until the seed commits.
  const r=indexedDB.open('thiepn-hub-notes-v1',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('notes').add({id,type:'text',title:'Existing N01 note',content:'Retained',category:'Devotions',createdAt:1,updatedAt:1,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1},'guest:'+id);};
  r.onsuccess=()=>r.result.close();
 },id);
 await page.goto('/home/notes/');await page.getByRole('button',{name:/Existing N01 note/}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('Retained');
});
