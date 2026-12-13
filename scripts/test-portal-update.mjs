import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

assert(process.argv[2], 'Provide the previous release dist directory');
let root=resolve(process.argv[2]);
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep))return res.writeHead(403).end();
  try{
    const body=await readFile(file);
    const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json'};
    res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]??'application/octet-stream','Cache-Control':'no-cache'});
    res.end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const ctx=await browser.newContext();
  const errors=[];
  ctx.on('weberror',e=>errors.push(e.error().message));
  const page=await ctx.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>navigator.serviceWorker.controller && localStorage.getItem('thiepn_hub_v1_state'));
  const old=await page.evaluate(()=>caches.keys());
  await page.goto(origin+'/home/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(async()=> (await indexedDB.databases()).some(db=>db.name==='thiepn-adaptive-workspace'));
  const saved=await page.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('thiepn-adaptive-workspace');r.onsuccess=()=>resolve(r.result)});
    const tx=db.transaction(['records','drafts','backups'],'readwrite');
    for(const store of ['records','drafts','backups'])tx.objectStore(store).put('sentinel-'+store,'user:00000000-0000-4000-8000-000000000001');
    await new Promise(resolve=>tx.oncomplete=resolve);
    db.close();
    const key='thiepn_hub_v1_state';
    const data=JSON.parse(localStorage.getItem(key));
    data.preferences.locale='de';
    data.preferences.displayName='Regression';
    data.pinnedAppIds=['notes','library'];
    localStorage.setItem(key,JSON.stringify(data));
    return data;
  });
  root=resolve('dist');
  const installing=ctx.waitForEvent('serviceworker');
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  const replacement=await installing;
  // Wait for the worker itself. Opening a new controlled tab while installation
  // is pending can keep the previous version alive throughout the test.
  await replacement.evaluate(async()=>{
    const worker=self.registration.installing ?? self.registration.waiting;
    if(worker && worker.state!=='installed') await new Promise((resolve,reject)=>{
      worker.addEventListener('statechange',()=>{
        if(worker.state==='installed') resolve();
        if(worker.state==='redundant') reject(Error('Worker installation failed'));
      });
    });
  });
  await page.close();
  await replacement.evaluate(async()=>{
    await self.clients.matchAll();
    const reg=self.registration;
    const worker=reg.waiting ?? reg.active;
    if(worker.state!=='activated') await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Worker activation timed out')),15000);
      worker.addEventListener('statechange',()=>{
        if(worker.state==='activated'){clearTimeout(timer);resolve();}
      });
    });
  });
  const next=await ctx.newPage();
  await next.goto(origin,{waitUntil:'domcontentloaded'});
  assert(await next.evaluate(async previous=>(await caches.keys()).every(k=>!previous.includes(k)),old));
  await next.waitForFunction(()=>document.documentElement.lang==='de'&&document.querySelector('#hub-main input'));
  const data=await next.evaluate(()=>JSON.parse(localStorage.getItem('thiepn_hub_v1_state')));
  assert.deepEqual(data.pinnedAppIds,saved.pinnedAppIds);
  assert.equal(data.preferences.displayName,'Regression');
  const sentinels=await next.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('thiepn-adaptive-workspace');r.onsuccess=()=>resolve(r.result)});
    return Promise.all(['records','drafts','backups'].map(store=>new Promise(resolve=>{
      const r=db.transaction(store).objectStore(store).get('user:00000000-0000-4000-8000-000000000001');
      r.onsuccess=()=>resolve(r.result);
    })));
  });
  assert.deepEqual(sentinels,['sentinel-records','sentinel-drafts','sentinel-backups']);
  await ctx.setOffline(true);
  await next.reload({waitUntil:'domcontentloaded'});
  await next.waitForFunction(()=>document.documentElement.lang==='de'&&document.querySelector('#hub-main input'));
  await next.getByRole('button',{name:'Einstellungen & Konto'}).first().click({timeout:4000});
  await next.getByRole('button',{name:'한국어'}).click({timeout:4000});
  await next.waitForFunction(()=>document.documentElement.lang==='ko',null,{timeout:5000}).catch(async e=>{console.log(await next.evaluate(()=>[document.documentElement.lang,JSON.parse(localStorage.getItem('thiepn_hub_v1_state')).preferences.locale,document.body.innerText.slice(0,200)]));throw e});
  assert.deepEqual(errors,[]);
  console.log('Worker replaced, portal preferences and scoped stores preserved, offline DE to KO passed.');
}finally{await browser.close();server.close();}
