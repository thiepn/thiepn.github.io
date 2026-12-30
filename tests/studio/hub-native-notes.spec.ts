import {test,expect} from '@playwright/test';
import {createServer,get} from 'node:http';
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
test('offline reload and mobile writing',async({page,context,browserName,baseURL})=>{
 // Firefox/WebKit offline emulation may bypass worker navigation entirely.
 // Exercise actual HTTP unavailability on an isolated loopback origin instead.
 const server=browserName==='chromium'?null:createServer((req,res)=>{
  const target=new URL(req.url!,baseURL);
  if(target.origin!==baseURL){res.writeHead(403).end();return;}
  const upstream=get(target,response=>{res.writeHead(response.statusCode!,response.headers);response.pipe(res);});
  upstream.on('error',()=>res.destroy());
 });
 try{
  if(server)await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const address=server?.address(),origin=address&&typeof address!=='string'?'http://127.0.0.1:'+address.port:baseURL!;
  await page.setViewportSize({width:390,height:844});await page.goto(origin+'/home/notes/');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await expect.poll(()=>page.evaluate(async()=>!!(await caches.match('/home/notes/')))).toBe(true);
  await page.getByRole('button',{name:'+ New note'}).click();
  await page.getByRole('textbox',{name:'Note title'}).fill('Offline');
  await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
  if(server){const closed=new Promise<void>(resolve=>server.close(()=>resolve()));server.closeAllConnections();await closed;await expect(context.request.get(origin+'/home/notes/')).rejects.toThrow(/ECONNREFUSED/);}
  else await context.setOffline(true);
  await page.getByRole('textbox',{name:'Note body'}).fill('No network');
  await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
  await page.reload();await page.getByRole('button',{name:/Offline/}).click();
  await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('No network');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'Focus writing'}).click();
  await expect(page.getByRole('textbox',{name:'Note body'})).toBeVisible();
 }finally{if(server?.listening){server.closeAllConnections();server.close();}else if(!server)await context.setOffline(false);}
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
test('migration preview, import, repeat and recoverable rollback with synthetic backup',async({page})=>{
 const id='50000000-0000-4000-8000-000000000005';
 const backup={format:'thiepn.notes.backup',formatVersion:2,databaseVersion:3,data:{notes:[{id,type:'text',title:'Imported fixture',content:'Original text',createdAt:100,updatedAt:100,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1}],checklistItems:[],labels:[],noteLabels:[],attachments:[],revisions:[],settings:[],reminders:[]}};
 await page.goto('/home/notes/');
 await page.getByText('Import existing notes',{exact:true}).click();
 const upload=()=>page.locator('[data-hn-backup]').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await upload();
 await expect(page.locator('[data-hn-migration-status]')).toContainText('1 ready');
 await expect(page.locator('[data-hn-list] button')).toHaveCount(0);
 await page.locator('[data-hn-commit]').click();
 await expect(page.locator('[data-hn-migration-status]')).toContainText('1 notes imported');
 await expect(page.locator('[data-hn-list] button')).toHaveCount(1);
 await upload();await expect(page.locator('[data-hn-migration-status]')).toContainText('1 already present');
 await expect(page.locator('[data-hn-commit]')).toBeHidden();
 await page.locator('[data-hn-rollback]').click();
 await expect(page.locator('[data-hn-migration-status]')).toContainText('1 unchanged imported notes moved to Trash');
 await page.locator('[data-hn-view=trash]').click();
 await page.getByRole('button',{name:/Imported fixture/}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('Original text');
});
test('quick capture saves directly to native notes and global search opens the result',async({page})=>{
 await page.goto('/home/');
 await expect(page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
 await page.getByRole('button',{name:'Quick capture in Hub'}).click();
 await page.locator('[data-workspace-dialog] [data-capture-draft]').fill('Capture fixture\nUnique searchable paragraph');
 await page.locator('[data-workspace-dialog] [data-capture-kind]').selectOption('note');
 await page.locator('[data-dialog-submit]').click();
 await expect(page.locator('[data-workspace-dialog]')).toBeHidden();
 await page.locator('[data-action=search]').first().click();
 await page.locator('#workspace-search').fill('Unique searchable paragraph');
 const result=page.locator('[data-search-results] a[href*="#note="]').filter({hasText:'Capture fixture'});
 await expect(result).toBeVisible();await result.click();
 await expect(page.getByRole('textbox',{name:'Note title'})).toHaveValue('Capture fixture');
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue(/Unique searchable paragraph/);
});
test('migration rollback never trashes a note edited since import',async({page})=>{
 const id='60000000-0000-4000-8000-000000000006';
 const backup={format:'thiepn.notes.backup',formatVersion:2,databaseVersion:3,data:{notes:[{id,type:'text',title:'Keep edited import',content:'Before',createdAt:100,updatedAt:100,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1}],checklistItems:[],labels:[],noteLabels:[],attachments:[],revisions:[],settings:[],reminders:[]}};
 await page.goto('/home/notes/');await page.getByText('Import existing notes',{exact:true}).click();
 await page.locator('[data-hn-backup]').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await expect(page.locator('[data-hn-migration-status]')).toContainText('1 ready');
 await page.locator('[data-hn-commit]').click();await page.getByRole('button',{name:/Keep edited import/}).click();
 await page.getByRole('textbox',{name:'Note body'}).fill('After import — preserve this edit');
 await expect(page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await page.locator('[data-hn-rollback]').click();
 await expect(page.locator('[data-hn-migration-status]')).toContainText('0 unchanged imported notes moved to Trash');
 await page.getByRole('button',{name:/Keep edited import/}).click();
 await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('After import — preserve this edit');
});
test('fresh Home does not create native notes storage until explicit use',async({page})=>{
 // WebKit can recreate the IDBFactory JS wrapper, losing instance-level
 // monkey patches. Observe the prototype and the actual database catalogue.
 await page.addInitScript(()=>{
  const open=IDBFactory.prototype.open,names:string[]=[];
  Object.assign(window,{fixtureNativeOpens:names});
  IDBFactory.prototype.open=function(name,version){names.push(name);return version===undefined?open.call(this,name):open.call(this,name,version);};
 });
 await page.goto('/home/');await expect(page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
 await expect(page.locator('[data-workspace]')).toHaveAttribute('data-calendar-private','false');
 expect(await page.evaluate(()=>((window as unknown as {fixtureNativeOpens:string[]}).fixtureNativeOpens))).not.toContain('thiepn-hub-notes-v1');
 expect(await page.evaluate(async()=> (await indexedDB.databases()).map(db=>db.name))).not.toContain('thiepn-hub-notes-v1');
 await page.locator('[data-action=search]').first().click();
 await expect(page.locator('[data-search-dialog]')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>((window as unknown as {fixtureNativeOpens:string[]}).fixtureNativeOpens))).toContain('thiepn-hub-notes-v1');
 await expect.poll(()=>page.evaluate(async()=> (await indexedDB.databases()).find(db=>db.name==='thiepn-hub-notes-v1')?.version)).toBe(2);
});
test('existing Hub quick note is copied without modifying the original and exported as Markdown',async({page})=>{
 const id='70000000-0000-4000-8000-000000000007';
 await page.goto('/home/');await expect(page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
 await page.evaluate(async id=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('thiepn-adaptive-workspace');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('records','readwrite'),s=tx.objectStore('records'),r=s.get('guest');r.onsuccess=()=>{const state=JSON.parse(r.result);state.notes.push({id,title:'Legacy quick fixture',body:'Markdown **body**',updatedAt:'2026-01-01T00:00:00.000Z'});state.revision++;s.put(JSON.stringify(state),'guest');};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});db.close();
 },id);
 await page.goto('/home/notes/');await page.getByText('Import existing notes',{exact:true}).click();await page.locator('[data-hn-preview-quick]').click();await expect(page.locator('[data-hn-migration-status]')).toContainText('1 ready');
 await page.locator('[data-hn-commit]').click();await page.getByRole('button',{name:/Legacy quick fixture/}).click();await expect(page.getByRole('textbox',{name:'Note body'})).toHaveValue('Markdown **body**');
 const download=page.waitForEvent('download');await page.locator('[data-hn-export]').click();expect((await download).suggestedFilename()).toBe('Legacy quick fixture.md');
 const original=await page.evaluate(async id=>{const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('thiepn-adaptive-workspace');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});const result=await new Promise<string>((resolve,reject)=>{const r=db.transaction('records').objectStore('records').get('guest');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});db.close();return JSON.parse(result).notes.find((n:{id:string})=>n.id===id);},id);
 expect(original).toMatchObject({id,title:'Legacy quick fixture',body:'Markdown **body**'});
});
test('explicit search does not wait for passive database enumeration',async({page})=>{
 await page.addInitScript(()=>{
  const enumerate=IDBFactory.prototype.databases;
  const fixture={calls:0,databases:()=>enumerate.call(indexedDB)};
  Object.assign(window,{fixtureNativeDiscovery:fixture});
  // Keep the application's passive enumeration pending, but allow the test
  // to query the actual database catalogue without creating anything.
  IDBFactory.prototype.databases=function(){fixture.calls++;return new Promise(()=>{});};
 });
 await page.goto('/home/');await expect(page.locator('[data-workspace]')).toHaveAttribute('data-calendar-private','false');
 const discovered=()=>page.evaluate(()=> (window as unknown as {fixtureNativeDiscovery:{calls:number}}).fixtureNativeDiscovery.calls);
 const nativeVersion=()=>page.evaluate(async()=> (await (window as unknown as {fixtureNativeDiscovery:{databases:()=>Promise<IDBDatabaseInfo[]>}}).fixtureNativeDiscovery.databases()).find(db=>db.name==='thiepn-hub-notes-v1')?.version);
 await expect.poll(discovered).toBeGreaterThan(0);
 expect(await nativeVersion()).toBeUndefined();
 await page.locator('[data-action=search]').first().click();await expect(page.locator('[data-search-dialog]')).toBeVisible();
 await expect.poll(nativeVersion).toBe(2);
});
