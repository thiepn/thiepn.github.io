import { test,expect,type Browser,type Page } from '@playwright/test';
import fs from 'node:fs';
const configuration=JSON.parse(fs.readFileSync('src/data/hub-account.json','utf8'));
const OWNER='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222';
const base='http://127.0.0.1:4321';
const jwt=(owner:string)=>['fixture',Buffer.from(JSON.stringify({sub:owner,client_id:configuration.clientId,iss:configuration.issuer+'/auth/v1',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'fixture'].join('.');
function backend(options={sharing:false,probeEligible:false}) {
 const failures=new Map<string,number>();
 const native=new Map<string,Map<string,{version:number;note:any}>>();let notesOffline=false,lostNative=false;
 const heads=new Map<string,{revision:number;state:unknown}>(),receipts=new Map<string,{hash:string;revision:number}>();
 let challenge='',exchanges=0,refreshes=0,probeDelay=0;let unavailable=false;const writes:{owner:string;state:any}[]=[];
 return {heads,failures,writes,native,notesOffline:(v:boolean)=>{notesOffline=v;},loseNative:()=>{lostNative=true;},delayProbe:(ms:number)=>probeDelay=ms,accountSignedIn:(value:boolean)=>options.probeEligible=value,exchanges:()=>exchanges,refreshes:()=>refreshes,offline:(value:boolean)=>unavailable=value,async device(browser:Browser,owner:string|null=OWNER,viewport={width:1440,height:1024},clock=false,storageMode:'normal'|'quota'|'session-blocked'|'idb-blocked'='normal') {
  const context=await browser.newContext({viewport,timezoneId:'Europe/Berlin',serviceWorkers:'block'});
  if(storageMode!=='normal')await context.addInitScript(mode=>{
   if(location.origin!=='https://thiepn.dev')return;
   if(mode==='idb-blocked'){const open=indexedDB.open.bind(indexedDB);indexedDB.open=(name,version)=>{if(name==='thiepn-hub-account')throw new DOMException('Fixture blocks Account IndexedDB','SecurityError');return open(name,version);};return;}
   if(mode==='session-blocked'){
    if(localStorage.getItem('fixture:session-recovered')!=='1')Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw new DOMException('Fixture blocks session storage','SecurityError');}});
    return;
   }
   if(sessionStorage.getItem('fixture:quota-filled'))return;
   sessionStorage.setItem('fixture:quota-filled','1');
   let i=0;for(const size of [500_000,10_000,100,1]){try{for(let n=0;n<1000;n++)localStorage.setItem('fixture:app-data:'+i++,'x'.repeat(size));}catch{}}
  },storageMode);
  if(owner)await context.addInitScript(({owner,token})=>localStorage.setItem('thiepn:hub-sso:v1:tokens',JSON.stringify({accessToken:token,refreshToken:'fixture-refresh',expiresAt:Date.now()+3600000,scope:'openid email profile offline_access'})),{owner,token:jwt(owner)});
  await context.route('https://thiepn.dev/**',async route=>{
   try {const url=new URL(route.request().url());const response=await context.request.get(base+url.pathname+url.search,{maxRetries:2});expect(new URL(response.url()).origin).toBe(base);await route.fulfill({response});}
   catch(error){
    // A late favicon/stylesheet request may be cancelled by context teardown.
    // Keep failures observable while any test page is still open.
    if(context.pages().some(page=>!page.isClosed()))throw error;
   }
  });
  let probeRequests=0;
  await context.route('https://account.thiepn.dev/**',async route=>{probeRequests++;if(probeDelay)await new Promise(resolve=>setTimeout(resolve,probeDelay));await route.fulfill({contentType:'text/html',body:`<script>parent.postMessage(${JSON.stringify({type:'thiepn:sso-probe:v1',clientId:configuration.clientId,signedIn:options.probeEligible,eligible:options.probeEligible})},'https://thiepn.dev')</script>`});});
  await context.route('https://thiepn-core-gateway.thiepn.workers.dev/v1/languages/dashboard',async route=>{
   const request=route.request();expect(request.method()).toBe('GET');const bearer=request.headers().authorization??'';expect(bearer).toMatch(/^Bearer fixture\./);const token=JSON.parse(Buffer.from(bearer.split('.')[1]!,'base64url').toString());expect(token.client_id).toBe(configuration.clientId);expect([OWNER,OTHER]).toContain(token.sub);
   await route.fulfill({json:{ok:true,data:{schema:'thiepn-language-dashboard',schemaVersion:1,contractVersion:'p9-dashboard-v1',generatedAt:new Date().toISOString(),enrollments:[],snapshots:[]}}});
  });
  await context.route(configuration.issuer+'/**',async route=>{
   if(unavailable){await route.abort('internetdisconnected');return;}
   const request=route.request(),url=new URL(request.url());
   if(url.pathname==='/auth/v1/oauth/authorize'){expect(url.searchParams.get('client_id')).toBe(configuration.clientId);expect(url.searchParams.get('code_challenge_method')).toBe('S256');challenge=url.searchParams.get('code_challenge')!;const callback=new URL(configuration.callback);callback.searchParams.set('code','fictional-one-use-code');callback.searchParams.set('state',url.searchParams.get('state')!);await route.fulfill({contentType:'text/html',body:'<script>location.replace('+JSON.stringify(callback.href)+')</script>'});return;}
   if(url.pathname==='/auth/v1/oauth/token'){const data=request.postDataJSON();if(data.grant_type==='refresh_token'){expect(data.client_id).toBe(configuration.clientId);expect(data.refresh_token).toBe('fixture-refreshed');refreshes++;await new Promise(resolve=>setTimeout(resolve,100));await route.fulfill({json:{access_token:jwt(OWNER),refresh_token:'fixture-rotated',expires_in:3600,scope:'openid email profile offline_access',token_type:'bearer'}});return;}expect(data.client_id).toBe(configuration.clientId);expect(data.code).toBe('fictional-one-use-code');const {createHash}=await import('node:crypto');expect(createHash('sha256').update(data.code_verifier).digest('base64url')).toBe(challenge);exchanges++;await route.fulfill({json:{access_token:jwt(OWNER),refresh_token:'fixture-refreshed',expires_in:3600,scope:'openid email profile offline_access',token_type:'bearer'}});return;}
   const payload=JSON.parse(Buffer.from((request.headers().authorization??'').split('.')[1]??'','base64url').toString()||'{}');const uid=payload.sub;
   if(url.pathname==='/auth/v1/user'){await route.fulfill({json:{id:uid,email:'fixture@example.test'}});return;}
   const rpc=url.pathname.split('/').at(-1)!,data=request.postDataJSON()??{};let result:unknown;
   const failure=failures.get(rpc);if(failure){await route.fulfill({status:failure,json:{message:'PRIVATE backend error body'}});return;}
   if(rpc==='get_thiepn_hub_connections')result={owner:uid,notes:{permissions:options.sharing?['notes.hub.summary.read']:[],revision:options.sharing?OTHER:null},tms60:options.sharing?[{translation:'esv',permissions:['tms60.hub.summary.read'],revision:OTHER}]:[],library:options.sharing};
   else if(rpc==='read_thiepn_hub_notes')result=[{user_id:uid,note_id:OTHER,title:'Connected Notes title',deleted_at:null,trashed_at:null,archived_at:null}];
   else if(rpc==='read_thiepn_hub_library')result={owner:uid,items:[{title:'Connected Library book',percentage:50}]};
   else if(rpc==='read_thiepn_hub_tms60')result={schemaVersion:1,providerId:'tms60',operation:'summary',requestId:data.p_request_id,context:{scope:'account',accountId:uid,workspaceId:null,grantRevision:data.p_revision,translationId:data.p_translation},status:'ready',privacy:'private',coverage:'translation-cloud-snapshot',observedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),sourceUpdatedAt:null,data:{items:[],dueTaskCount:2,dueVerseCount:1,newVerseCount:3}};
   else if(rpc.includes('hub_native_note')) {
    expect(payload.client_id).toBe(configuration.clientId);
    if(notesOffline){await route.abort('internetdisconnected');return;}
    let records=native.get(uid);if(!records){records=new Map();native.set(uid,records);}
    if(rpc==='list_thiepn_hub_native_notes')result={owner:uid,items:[...records].sort(([a],[b])=>a.localeCompare(b)).filter(([id])=>!data.p_after||id>data.p_after).map(([id,r])=>({id,version:r.version}))};
    else if(rpc==='read_thiepn_hub_native_note')result={owner:uid,id:data.p_id,...records.get(data.p_id)};
    else if(rpc==='sync_thiepn_hub_native_note'){expect(data.p_note.id).toBe(data.p_id);const old=records.get(data.p_id),v=old?.version??0;if(v!==data.p_base_version){result={owner:uid,id:data.p_id,status:'conflict',version:v};}else{records.set(data.p_id,{version:v+1,note:data.p_note});if(lostNative){lostNative=false;await route.abort('failed');return;}result={owner:uid,id:data.p_id,status:'applied',version:v+1};}}
    else throw Error('Unexpected native RPC');
   }
   else if(rpc==='read_thiepn_hub_workspace')result={owner:uid,...(heads.get(uid)??{revision:0,state:null})};
   else if(rpc==='sync_thiepn_hub_workspace') {
    const key=uid+':'+data.p_mutation_id,hash=JSON.stringify(data),old=receipts.get(key),head=heads.get(uid)??{revision:0,state:null};
    if(old){if(old.hash!==hash){await route.fulfill({status:400,json:{message:'mutation reuse'}});return;}result={owner:uid,status:'applied',revision:old.revision};}
    else if(data.p_base_revision!==head.revision)result={owner:uid,status:'conflict',revision:head.revision};
    else{const revision=head.revision+1;heads.set(uid,{revision,state:data.p_state});receipts.set(key,{hash,revision});writes.push({owner:uid,state:data.p_state});result={owner:uid,status:'applied',revision};}
   } else {await route.fulfill({status:404,json:{message:'unexpected RPC'}});return;}
   await route.fulfill({json:result});
  });
  const page=await context.newPage();await page.bringToFront();if(clock)await page.clock.install();await page.goto('https://thiepn.dev/home/');if(storageMode==='session-blocked'){await expect(page.locator('[data-hub-account]')).toHaveAttribute('data-account-failure','SecurityError');return {page,context};}try {
   // Cold SSO includes the bounded eight-second Account probe plus PKCE
   // navigation and verification. Local-token/guest assertions stay at 5s.
   await expect(page.locator('[data-storage-label]')).toHaveText(owner||options.probeEligible?'THIEPN Account':'This device',{timeout:owner===null&&options.probeEligible?15_000:5_000});
  }catch(error){const state=await page.evaluate(()=>({path:location.pathname,visible:!document.hidden,hasAppToken:Boolean(localStorage.getItem('thiepn:hub-sso:v1:tokens'))}));throw new Error('Account bootstrap incomplete: '+JSON.stringify({probeRequests,exchanges,...state}),{cause:error});}await expect(page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');if(owner===null&&!options.probeEligible){await expect.poll(()=>probeRequests).toBeGreaterThan(0);await expect(page.locator('iframe[src*="/sso/probe"]')).toHaveCount(0);}return {page,context};
 }};
}
async function sync(page:Page){await page.locator('[data-action=cloud-retry]:visible').first().click();await expect(page.locator('[data-cloud-status]:visible').first()).toHaveText('Synced with your account');}
async function task(page:Page,title:string){await page.locator('[data-planner] [data-action=new-task]').first().click();await page.getByLabel('Task',{exact:true}).fill(title);await page.locator('[data-dialog-submit]').click();await expect(page.locator('[data-workspace-dialog]')).not.toBeVisible();}
test('two independent devices sync tasks, offline changes and app navigation without sharing another account',async({browser})=>{
 // This journey opens three independent devices and performs several sync cycles.
 // Preserve per-action/assertion deadlines; allow the complete journey to finish on WebKit.
 test.setTimeout(60_000);
 const api=backend(),a=await api.device(browser);await sync(a.page);await task(a.page,'First device task');await sync(a.page);
 const b=await api.device(browser);await sync(b.page);await expect(b.page.locator('.ws-task-title')).toHaveText('First device task');
 await task(b.page,'Second device task');await sync(b.page);await sync(a.page);await expect(a.page.locator('.ws-task-title')).toHaveText(['First device task','Second device task']);
 api.offline(true);await task(a.page,'Offline task');await a.page.locator('[data-action=cloud-retry]').first().click();await expect(a.page.locator('[data-cloud-status]').first()).not.toHaveText('Synced with your account');
 api.offline(false);await sync(a.page);await sync(b.page);await expect(b.page.locator('.ws-task-title')).toHaveCount(3);
 await a.page.locator('a[href="/apps/"]').first().click();await expect(a.page).toHaveURL('https://thiepn.dev/apps/');await a.page.locator('a[href="/?desk"]').first().click();await expect(a.page.locator('.ws-task-title')).toHaveCount(3);
 const other=await api.device(browser,OTHER);await sync(other.page);await expect(other.page.locator('.ws-task-title')).toHaveCount(0);expect(api.heads.get(OTHER)?.state).not.toEqual(api.heads.get(OWNER)?.state);
 await Promise.all([a.context.close(),b.context.close(),other.context.close()]);
});
test('remote updates preserve an active capture draft and signing out clears account data',async({browser})=>{
 // Two devices, multiple sync cycles and WebKit context shutdown share this budget.
 // Individual action/assertion deadlines remain unchanged.
 test.setTimeout(60_000);
 const api=backend(),a=await api.device(browser);await sync(a.page);const b=await api.device(browser);await sync(b.page);
 const capture=a.page.locator('[data-capture-draft]');await capture.fill('Still typing');await task(b.page,'Remote task');await sync(b.page);
 await a.page.locator('[data-action=cloud-retry]').first().click(); // Clicking finishes focus; edit text must still be preserved.
 await expect(capture).toHaveValue('Still typing');await sync(a.page);await expect(capture).toHaveValue('Still typing');
 await a.page.locator('.ws-topbar [data-action=account]').click();await a.page.locator('[data-auth-logout]').click();await expect(a.page.locator('[data-storage-label]')).toHaveText('This device');await expect(a.page.locator('.ws-task-title')).toHaveCount(0);await expect(a.page.locator('[data-capture-draft]')).toHaveValue('');
 await Promise.all([a.context.close(),b.context.close()]);
});
test('mobile account dialog exposes cloud status and recovery actions',async({browser})=>{
 const api=backend(),a=await api.device(browser,OWNER,{width:390,height:844});await expect(a.page.locator('[data-cloud-status]').first()).toHaveText('Synced with your account');await a.page.locator('.ws-topbar [data-action=account]').click();await expect(a.page.locator('[data-account-dialog] [data-cloud-status]')).toHaveText('Synced with your account');await expect(a.page.locator('[data-account-dialog] [data-action=cloud-retry]')).toBeVisible();await a.context.close();
});

test('the shared SDK completes explicit PKCE sign-in and consumes the callback once',async({browser})=>{
 const api=backend(),a=await api.device(browser,null);await a.page.locator('.ws-topbar [data-action=account]').click();await a.page.locator('[data-auth-login]').click();await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');await expect(a.page).toHaveURL('https://thiepn.dev/?desk');expect(api.exchanges()).toBe(1);await a.page.reload();await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');expect(api.exchanges()).toBe(1);await a.context.close();
});
test('an eligible Account session connects Hub automatically through tokenless SSO and PKCE',async({browser})=>{
 const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null);expect(api.exchanges()).toBe(1);await sync(a.page);await a.context.close();
});
for(const storageMode of ['normal','idb-blocked'] as const)test(`fresh tabs reuse the connected session after previous tabs close (${storageMode})`,async({browser})=>{
 const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null,undefined,false,storageMode);
 expect(api.exchanges()).toBe(1);await a.page.close();
 const next=await a.context.newPage();const destinations:string[]=[];next.on('framenavigated',frame=>{if(frame===next.mainFrame())destinations.push(frame.url());});
 await next.goto('https://thiepn.dev/home/');await expect(next.locator('[data-storage-label]')).toHaveText('THIEPN Account');
 expect(api.exchanges()).toBe(1);expect(destinations.every(url=>new URL(url).origin==='https://thiepn.dev')).toBe(true);
 await a.context.close();
});
test('concurrent new tabs share one rotating refresh even without Web Locks',async({browser})=>{
 const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null);
 // Finish the initial device sync before deliberately expiring its credential.
 // Closing a page during an unrelated refresh lease is a different scenario.
 await sync(a.page);
 await expect.poll(()=>a.page.evaluate(()=>new Promise<boolean>((resolve,reject)=>{
  const request=indexedDB.open('thiepn-hub-account');request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('session','readonly');
   const read=tx.objectStore('session').get('thiepn:hub-account-storage:refresh-lease');
   tx.oncomplete=()=>{db.close();resolve(Boolean(read.result));};tx.onabort=()=>{db.close();reject(tx.error);};
  };request.onerror=()=>reject(request.error);
 }))).toBe(false);
 await a.page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const request=indexedDB.open('thiepn-hub-account');request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('session','readwrite'),store=tx.objectStore('session'),read=store.get('thiepn:hub-sso:v1:tokens');
   read.onsuccess=()=>{const record=read.result,token=JSON.parse(record.value);token.expiresAt=0;record.value=JSON.stringify(token);store.put(record,'thiepn:hub-sso:v1:tokens');};
   tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);
  };request.onerror=()=>reject(request.error);
 }));
 await a.page.close();
  // Model two simultaneously visible windows sharing one storage partition.
  // Headless browsers can otherwise mark all but the last created tab hidden;
  // Hub intentionally defers discovery in a hidden document. Only visibility
  // and Web Locks availability are simulated, never IndexedDB or OAuth.
  await a.context.addInitScript(()=>{
    if(location.origin!=='https://thiepn.dev')return;
    Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});
  });
  const pages=await Promise.all([a.context.newPage(),a.context.newPage()]);
  try {
   await Promise.all(pages.map(async page=>{
    await page.goto('https://thiepn.dev/home/');
    expect(await page.evaluate(()=>({hidden:document.hidden,locks:Boolean(navigator.locks)}))).toEqual({hidden:false,locks:false});
    await expect(page.locator('[data-storage-label]')).toHaveText('THIEPN Account');
    await expect(page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
   }));
   expect(api.exchanges()).toBe(1);expect(api.refreshes()).toBe(1);
  } finally {await a.context.close();}
});
test('Account startup recovers an abandoned lifetime lease without waiting for expiry',async({browser})=>{
 const api=backend({sharing:true,probeEligible:false}),a=await api.device(browser);
 try{
  await sync(a.page);
  // Firefox/Chromium/WebKit with Web Locks: simulate the exact persistent
  // state left when an old document terminates before releasing its lease.
  // Do not change token records or the browser's lock implementation.
  expect(await a.page.evaluate(()=>!!navigator.locks)).toBe(true);
  await expect.poll(()=>a.page.evaluate(()=>new Promise<boolean>((resolve,reject)=>{
   const request=indexedDB.open('thiepn-hub-account');request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('session','readwrite'),store=tx.objectStore('session');
    const key='thiepn:hub-account-storage:refresh-lease',read=store.get(key);
    let seeded=false;
    read.onsuccess=()=>{if(!read.result){store.put({owner:crypto.randomUUID(),expiresAt:Date.now()+45_000,webLock:true},key);seeded=true;}};
    tx.oncomplete=()=>{db.close();resolve(seeded);};tx.onabort=()=>{db.close();reject(tx.error);};
   };request.onerror=()=>reject(request.error);
  }))).toBe(true);
  await a.page.goto('https://thiepn.dev/home/connections/');
  await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');
  await expect(a.page.locator('[data-source-status=notes]')).toHaveText('Connected · fresh summary');
  expect(api.exchanges()).toBe(0);expect(api.refreshes()).toBe(0);
 }finally{await a.context.close();}
});
test('durable Account token cannot be downgraded by stale localStorage mirror',async({browser})=>{
  const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null);
  expect(api.exchanges()).toBe(1);
  await a.page.evaluate(()=>{
    const key='thiepn:hub-sso:v1:tokens';
    const original=JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key,JSON.stringify({...original,expiresAt:0}));
  });
  await a.page.close();
  const next=await a.context.newPage();
  await next.goto('https://thiepn.dev/home/');
  await expect(next.locator('[data-storage-label]')).toHaveText('THIEPN Account');
  expect(api.exchanges()).toBe(1);
  expect(api.refreshes()).toBe(0);
  await a.context.close();
});
test('full app storage does not block automatic Account connection or erase app data',async({browser})=>{
 const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null,undefined,false,'quota');
 const preserved=()=>a.page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('fixture:app-data:')).reduce((size,key)=>size+localStorage.getItem(key)!.length,0));
 const before=await preserved();expect(before).toBeGreaterThan(4_000_000);expect(api.exchanges()).toBe(1);await sync(a.page);
 await a.page.reload();await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');expect(api.exchanges()).toBe(1);expect(await preserved()).toBe(before);
 const other=await a.context.newPage();await other.goto('https://thiepn.dev/home/');await expect(other.locator('[data-storage-label]')).toHaveText('THIEPN Account',{timeout:15_000});expect(api.exchanges()).toBe(1);
 await a.page.locator('.ws-topbar [data-action=account]').click();await a.page.locator('[data-auth-logout]').click();await expect(other.locator('[data-storage-label]')).toHaveText('This device');
 await a.page.reload();await expect(a.page.locator('[data-storage-label]')).toHaveText('This device');expect(await preserved()).toBe(before);
 await Promise.all([a.page.close(),other.close()]);const fresh=await a.context.newPage();await fresh.goto('https://thiepn.dev/home/');await expect(fresh.locator('[data-storage-label]')).toHaveText('This device');expect(api.exchanges()).toBe(1);await a.context.close();
});
test('Try again restarts Account initialization after session storage recovers',async({browser})=>{
 const api=backend({sharing:false,probeEligible:true}),a=await api.device(browser,null,undefined,false,'session-blocked');
 await a.page.locator('.ws-topbar [data-action=account]').click();await expect(a.page.locator('[data-auth-status]')).toContainText('session storage');
 await a.page.evaluate(()=>localStorage.setItem('fixture:session-recovered','1'));await a.page.locator('[data-auth-retry]').click();
 await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account',{timeout:15_000});expect(api.exchanges()).toBe(1);await a.context.close();
});
test('visitors get an introduction and can choose their local workspace without signing in',async({browser})=>{
 const api=backend(),a=await api.device(browser,null);
 await expect(a.page.locator('[data-visitor-welcome]')).toBeVisible();await expect(a.page.getByRole('heading',{level:1})).toHaveText('THIEPN Hub');await expect(a.page.locator('[data-visitor-welcome] a[href="/apps/"]')).toBeVisible();
 await a.page.getByRole('link',{name:'Explore apps',exact:false}).click();await expect(a.page).toHaveURL('https://thiepn.dev/apps/');await expect(a.page.locator('[data-hub-item]')).toHaveCount(14);
 await a.page.goto('https://thiepn.dev/home/');await a.page.getByRole('button',{name:'Use this workspace',exact:true}).click();await expect(a.page.locator('[data-visitor-welcome]')).not.toBeVisible();
 await a.page.reload();await expect(a.page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');await expect(a.page.locator('[data-visitor-welcome]')).not.toBeVisible();expect(api.exchanges()).toBe(0);await a.context.close();
});
test('Account initialization failure leaves local tasks usable and persistent',async({browser})=>{
 const api=backend(),a=await api.device(browser,null,undefined,false,'session-blocked');
 await expect(a.page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');await expect(a.page.locator('[data-visitor-welcome]')).toBeVisible();
 await a.page.locator('[data-planner] [data-action=new-task]').first().click();await a.page.getByLabel('Task',{exact:true}).fill('Works without Account');await a.page.locator('[data-workspace-dialog]').getByRole('button',{name:'Save',exact:true}).click();
 await expect(a.page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');await expect(a.page.locator('[data-visitor-welcome]')).not.toBeVisible();
 await a.page.reload();await expect(a.page.locator('.ws-task-title')).toContainText('Works without Account');await expect(a.page.locator('[data-storage-label]')).toHaveText('This device');
 await a.page.locator('.ws-topbar [data-action=account]').click();await expect(a.page.locator('[data-auth-status]')).toContainText('session storage is blocked');expect(api.exchanges()).toBe(0);expect(api.writes).toHaveLength(0);await a.context.close();
});
test('consented Notes, Library and TMS60 insights appear together and clear with privacy',async({browser})=>{
 const api=backend({sharing:true,probeEligible:false}),a=await api.device(browser);const widget=a.page.locator('[data-widget-type=continue]');await expect(widget).toContainText('Connected Notes title');await expect(widget).toContainText('Connected Library book');await expect(widget).toContainText('50% read');await expect(widget).toContainText('2 reviews due');await a.page.locator('.ws-topbar [data-action=account]').click();await a.page.locator('[data-action=privacy]').first().click();await expect(a.page.locator('[data-workspace-content]')).not.toContainText('Connected Notes title');await expect(a.page.locator('[data-workspace-content]')).not.toContainText('Connected Library book');await a.context.close();
});

test('an account change from another tab saves pending capture to the old owner without uploading it to the new owner',async({browser})=>{
 const api=backend(),a=await api.device(browser);await sync(a.page);await a.page.locator('[data-capture-draft]').fill('Draft owned by the first account');
 await a.page.evaluate(token=>{localStorage.setItem('thiepn:hub-sso:v1:tokens',JSON.stringify({accessToken:token,refreshToken:'fixture-refresh',expiresAt:Date.now()+3600000,scope:'openid email profile offline_access'}));window.dispatchEvent(new StorageEvent('storage',{key:'thiepn:hub-sso:v1:tokens'}));},jwt(OTHER));
 await expect(a.page.locator('[data-capture-draft]')).toHaveValue('');await sync(a.page);
 const old=await a.page.evaluate(owner=>new Promise<string>((resolve,reject)=>{const request=indexedDB.open('thiepn-adaptive-workspace',1);request.onsuccess=()=>{const db=request.result,read=db.transaction('records').objectStore('records').get('user:'+owner);read.onsuccess=()=>{resolve(read.result);db.close();};read.onerror=()=>reject(read.error);};request.onerror=()=>reject(request.error);}),OWNER);
 expect(JSON.parse(old).captureDraft).toBe('Draft owned by the first account');expect(api.writes.filter(write=>write.owner===OTHER).every(write=>write.state.captureDraft==='')).toBe(true);await a.context.close();
});

// Exercises the real shared shell and summary readers, not a standalone status fixture.
test('Connections preserves last success, distinguishes revoked access and exports only safe diagnostics',async({browser})=>{
 const api=backend({sharing:true,probeEligible:false}),a=await api.device(browser);
 try {
  await a.page.goto('https://thiepn.dev/home/connections/');
  await a.page.bringToFront();
  await expect.poll(()=>a.page.evaluate(()=>document.visibilityState)).toBe('visible');
  await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');
  await expect(a.page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
  await expect(a.page.locator('[data-workspace]')).toHaveAttribute('data-calendar-private','false');
  const notes=a.page.locator('[data-source-status=notes]'),detail=a.page.locator('[data-source-detail=notes]');
  await expect(notes).toHaveText('Connected · fresh summary');await expect(detail).toContainText('Last successful read');
  api.failures.set('read_thiepn_hub_notes',403);
  await a.page.getByRole('button',{name:'Refresh connections',exact:true}).click();
  await expect(notes).toHaveText('Sharing needs attention');await expect(detail).toContainText('Last successful read');await expect(detail).toContainText('permission-required');
  await expect(a.page.locator('[data-source-status=library]')).toHaveText('Connected · fresh summary');
  await expect(a.page.locator('[data-source-repair=notes] a')).toHaveAttribute('href','https://account.thiepn.dev/hub/connections');
  const downloadPromise=a.page.waitForEvent('download');await a.page.getByRole('button',{name:'Export diagnostics',exact:true}).click();const download=await downloadPromise;
  const report=JSON.parse(fs.readFileSync((await download.path())!,'utf8'));
  expect(report.sources.find((row:any)=>row.source==='notes')).toMatchObject({status:'revoked',errorCode:'permission-required'});
  expect(JSON.stringify(report)).not.toMatch(/PRIVATE|Connected Notes title|Connected Library book|fixture-refresh|note_id|accessToken/);
  // Refreshing status must not replace the focused recovery control every second.
  const repair=a.page.locator('[data-source-repair=notes] a');await repair.focus();await expect(repair).toBeFocused();await a.page.waitForTimeout(1100);await expect(repair).toBeFocused();
  await a.page.locator('.ws-topbar [data-action=account]').click();await a.page.locator('[data-auth-logout]').click();
  await expect(notes).toHaveText('Account not connected');await expect(detail).toHaveText('No successful read in this tab');
 }finally{await a.context.close();}
});

test('hidden language apps do not request or expose their summaries',async({browser})=>{
 const api=backend(),a=await api.device(browser);
 try{
  const requests:string[]=[];
  a.context.on('request',request=>{if(request.url().includes('/v1/languages/dashboard'))requests.push(request.url());});
  await a.page.reload();
  await a.page.bringToFront();
  await expect.poll(()=>a.page.evaluate(()=>document.visibilityState)).toBe('visible');
  await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account');
  await expect(a.page.locator('[data-workspace-status]')).toHaveText('Workspace saved locally');
  await expect(a.page.locator('[data-native-overview]')).toContainText('Today at a glance');
  await expect(a.page.locator('[data-action=refresh-languages], .ws-brief-languages, [data-source-today-languages]')).toHaveCount(0);
  expect(requests).toEqual([]);
 }finally{await a.context.close();}
});

for(const trigger of ['focus','periodic'] as const)test(`Account sign-in is discovered automatically after Hub is already open: ${trigger}`,async({browser})=>{
 const api=backend(),a=await api.device(browser,null,undefined,true);
 try{
  expect(api.exchanges()).toBe(0);api.accountSignedIn(true);
  await a.page.clock.fastForward(trigger==='focus'?31_000:61_000);
  if(trigger==='focus'){
   api.delayProbe(3000);
   await a.page.evaluate(()=>{let attempts=0;window.addEventListener('hub:before-account-navigation',event=>{if(++attempts===2)(event as CustomEvent<{wait(work:Promise<void>):void}>).detail.wait(new Promise<void>(resolve=>(window as any).__continueAccountNavigation=resolve));});});
   await a.page.locator('[data-capture-draft]').fill('Guest draft stays on its device');
   await a.page.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await expect(a.page.locator('iframe[src*="/sso/probe"]')).toHaveCount(1);
   await a.page.locator('[data-capture-draft]').fill('Latest guest draft written during discovery');
   await expect.poll(()=>a.page.evaluate(()=>typeof (window as any).__continueAccountNavigation)).toBe('function');
   await expect(a.page).toHaveURL('https://thiepn.dev/?desk');
   await a.page.evaluate(()=>(window as any).__continueAccountNavigation());
  }
  await expect(a.page.locator('[data-storage-label]')).toHaveText('THIEPN Account',{timeout:10_000});expect(api.exchanges()).toBe(1);
  if(trigger==='focus'){
   const guest=await a.page.evaluate(()=>new Promise<string>((resolve,reject)=>{const open=indexedDB.open('thiepn-adaptive-workspace',1);open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,read=db.transaction('records').objectStore('records').get('guest');read.onsuccess=()=>{resolve(read.result);db.close();};read.onerror=()=>reject(read.error);};}));
   expect(JSON.parse(guest).captureDraft).toBe('Latest guest draft written during discovery');await expect(a.page.locator('[data-capture-draft]')).toHaveValue('');
  }
 }finally{await a.context.close();}
});

for (const width of [390, 1280]) test('launcher account uses the workspace session and signs out across tabs '+width, async ({browser}) => {
  test.setTimeout(60000);
  const api = backend();
  const {page,context} = await api.device(browser,null,{width,height:844});
  await page.goto('https://thiepn.dev/');
  await page.getByRole('button',{name:'Preferences & Account'}).click();
  await page.getByRole('button',{name:/THIEPN Account/}).click();
  await page.locator('[data-auth-login]').click();
  await expect(page).toHaveURL('https://thiepn.dev/account/');
  await expect(page.locator('[data-auth-status]')).toHaveText('fixture@example.test');
  expect(api.exchanges()).toBe(1);
  await page.reload();
  await expect(page.locator('[data-auth-status]')).toHaveText('fixture@example.test');
  await page.getByRole('tab',{name:'Connections',exact:true}).click();
  await expect(page.locator('[data-auth-status]')).toHaveText('fixture@example.test');
  await expect(page.locator('[data-auth-switch]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const desk = await context.newPage();
  await desk.goto('https://thiepn.dev/?desk');
  await expect(desk.locator('[data-storage-label]')).toHaveText('THIEPN Account');
  await page.bringToFront();
  await page.locator('[data-auth-logout]').click();
  await expect(page.locator('[data-auth-login]')).toBeVisible();
  await desk.bringToFront();
  await expect(desk.locator('[data-storage-label]')).toHaveText('This device');
  await page.bringToFront();
  await page.reload();
  await expect(page.locator('[data-auth-login]')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('fixture@example.test');
  expect(api.exchanges()).toBe(1);
  await context.close();
});

test('launcher account reports blocked session storage and recovers after retry',async({browser})=>{
  const api=backend();
  const {page,context}=await api.device(browser,null,{width:390,height:844},false,'session-blocked');
  await page.goto('https://thiepn.dev/account/');
  await expect(page.locator('[data-auth-status]')).toContainText('session storage is blocked');
  await expect(page.locator('[data-auth-logout]')).toBeHidden();
  await expect(page.locator('[data-auth-login]')).toBeHidden();
  await page.evaluate(()=>localStorage.setItem('fixture:session-recovered','1'));
  await page.locator('[data-auth-retry]').click();
  await expect(page.locator('[data-auth-login]')).toBeVisible();
  expect(api.exchanges()).toBe(0);
  await context.close();
});

test('launcher account switch returns to Connections and does not upload local launcher settings', async ({browser})=>{
  const api=backend();
  const {page,context}=await api.device(browser,null);
  await page.goto('https://thiepn.dev/account/');
  await page.locator('#local-display-name').fill('Local name only');
  await page.getByRole('tab',{name:'Connections',exact:true}).click();
  await page.locator('[data-auth-login]').click();
  await expect(page).toHaveURL('https://thiepn.dev/connections/');
  await expect(page.locator('[data-auth-status]')).toHaveText('fixture@example.test');
  await page.locator('[data-auth-switch]').click();
  await expect.poll(()=>api.exchanges()).toBe(2);
  await expect(page.locator('[data-auth-status]')).toHaveText('fixture@example.test');
  await expect(page).toHaveURL('https://thiepn.dev/connections/');
  await page.getByRole('tab',{name:'THIEPN Account',exact:true}).click();
  await expect(page.locator('#local-display-name')).toHaveValue('Local name only');
  expect(JSON.stringify(api.writes)).not.toContain('Local name only');
  await context.close();
});

test('Native Notes N03: authenticated two-device sync, offline conflict and isolation',async({browser})=>{
 test.setTimeout(60_000);
 const api=backend(),a=await api.device(browser),b=await api.device(browser);
 const goto=async(p:Page)=>{await p.goto('https://thiepn.dev/home/notes/');await expect(p.locator('[data-hn-sync]')).toBeVisible();};
 const synced=async(p:Page)=>{await p.locator('[data-hn-sync]').click();await expect(p.locator('[data-hn-status]')).toContainText(/Notes synced with your account|Synced · both versions preserved/);};
 const body=(p:Page)=>p.getByRole('textbox',{name:'Note body'});
 await goto(a.page);await a.page.getByRole('button',{name:'+ New note'}).click();
 await a.page.getByRole('textbox',{name:'Note title'}).fill('Daily reflection');await body(a.page).fill('First');
 await expect(a.page.locator('[data-hn-save]')).toHaveText('Saved on this device');await synced(a.page);
 await goto(b.page);await synced(b.page);await b.page.getByRole('button',{name:/Daily reflection/}).click();await expect(body(b.page)).toHaveValue('First');
 api.notesOffline(true);await body(b.page).fill('Offline second');await expect(b.page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 await b.page.locator('[data-hn-sync]').click();await expect(b.page.locator('[data-hn-status]')).toContainText('sync unavailable');
 await body(a.page).fill('First device edit');await expect(a.page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 api.notesOffline(false);await synced(a.page);await synced(b.page);await expect(b.page.locator('[data-hn-list] button')).toHaveCount(2);await synced(a.page);
 await expect(a.page.locator('[data-hn-list] button')).toHaveCount(2);
 const other=await api.device(browser,OTHER);await goto(other.page);await synced(other.page);await expect(other.page.locator('[data-hn-list] button')).toHaveCount(0);
 expect(api.native.get(OWNER)?.size).toBe(2);expect(api.native.get(OTHER)?.size).toBe(0);
 await Promise.all([a.context.close(),b.context.close(),other.context.close()]);
});
test('Native Notes N03: lost response, permission denial and local recovery',async({browser})=>{
 test.setTimeout(45_000);
 const api=backend(),a=await api.device(browser);
 await a.page.goto('https://thiepn.dev/home/notes/');await expect(a.page.locator('[data-hn-sync]')).toBeVisible();
 api.notesOffline(true);
 await a.page.getByRole('button',{name:'+ New note'}).click();await a.page.getByRole('textbox',{name:'Note title'}).fill('Local draft');
 const body=a.page.getByRole('textbox',{name:'Note body'});await body.fill('Preserve this');
 await expect(a.page.locator('[data-hn-save]')).toHaveText('Saved on this device');
 api.notesOffline(false);api.loseNative();
 await a.page.locator('[data-hn-sync]').click();
 await expect(a.page.locator('[data-hn-status]')).toContainText('sync unavailable');
 expect(api.native.get(OWNER)?.size).toBe(1);
 await a.page.locator('[data-hn-sync]').click();await expect(a.page.locator('[data-hn-status]')).toHaveText('Notes synced with your account.');
 expect([...api.native.get(OWNER)!.values()].at(0)?.version).toBe(1);
 api.failures.set('sync_thiepn_hub_native_note',403);await body.fill('Denied but saved');
 await expect(a.page.locator('[data-hn-save]')).toHaveText('Saved on this device');await a.page.locator('[data-hn-sync]').click();
 await expect(a.page.locator('[data-hn-status]')).toContainText('sync unavailable');expect([...api.native.get(OWNER)!.values()].at(0)?.note.content).toBe('Preserve this');
 await a.page.reload();await a.page.getByRole('button',{name:/Local draft/}).click();await expect(body).toHaveValue('Denied but saved');
 api.failures.delete('sync_thiepn_hub_native_note');await a.page.locator('[data-hn-sync]').click();await expect(a.page.locator('[data-hn-status]')).toHaveText('Notes synced with your account.');
 expect([...api.native.get(OWNER)!.values()].at(0)?.note.content).toBe('Denied but saved');
 await a.context.close();
});
