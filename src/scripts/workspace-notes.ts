import {hubIdentity} from './portal-auth';
import {NotesSync} from '../lib/notes/sync';
import {nativeNotesTransport} from './native-notes-transport';
import {namespace,WorkspaceStore} from '../lib/workspace/store';
import {legacyCandidates,quickCandidates,migrationSummary,MAX_MIGRATION_BYTES,type MigrationCandidate,type MigrationPlan} from '../lib/notes/migration';
import {HubNotesRepository,NoteRevisionConflict} from '../lib/notes/repository';
import {findNotes,markdownFilename,noteTitle,MAX_NOTE_BYTES,uuid,type HubNote,type NoteView} from '../lib/notes/model';

const root=document.querySelector<HTMLElement>('[data-hub-notes]');
const shell=document.querySelector<HTMLElement>('[data-workspace]');
if(root&&shell){
 const el=<T extends HTMLElement=HTMLElement>(name:string)=>root.querySelector<T>('[data-hn-'+name+']')!;
 const status=el('status'),layout=el('layout'),list=el('list'),writing=el('writing'),empty=el('empty'),saveLabel=el('save');
 const title=el<HTMLInputElement>('title'),category=el<HTMLInputElement>('category'),body=el<HTMLTextAreaElement>('body');
 const search=el<HTMLInputElement>('search'),filter=el<HTMLSelectElement>('filter'),file=el<HTMLInputElement>('file');
 let store:HubNotesRepository|null=null,notes:HubNote[]=[],active:HubNote|null=null,view:NoteView='active';
 let epoch=0,authority='',timer:ReturnType<typeof setTimeout>|undefined,flight:Promise<boolean>|null=null,dirty=false,blocked=false,busy=false;
 let sync:NotesSync|null=null;
 let migration: {candidates:MigrationCandidate[];plan:MigrationPlan}|null=null,lastBatch:string|null=null;
 let tab:string=crypto.randomUUID();
 try{const prior=sessionStorage.getItem('thiepn:hub-notes:tab');if(uuid(prior))tab=prior;else sessionStorage.setItem('thiepn:hub-notes:tab',tab);}catch{/* IDB remains available */}
 const journalKey=(scope:string)=>'thiepn:hub-notes:draft:v1:'+scope+':'+tab;
 type Draft={id:string;revision:number;title:string;content:string;category:string};
 const allowed=()=>shell.dataset.calendarPrivate==='false'&&(hubIdentity.status==='signed-out'||hubIdentity.status==='signed-in');
 const scope=()=>allowed()?namespace(hubIdentity.status==='signed-in'?hubIdentity.id:null):null;
 const text=()=>({title:title.value,content:body.value,category:category.value});
 const snapshot=():Draft|null=>active?{id:active.id,revision:active.revision,...text()}:null;
 function journal(){if(!store||!active)return false;try{localStorage.setItem(journalKey(store.scope),JSON.stringify(snapshot()));return true;}catch{saveLabel.textContent='Draft not journaled; keep this tab open until saved.';return false;}}
 function clearJournal(owner:string){try{localStorage.removeItem(journalKey(owner));}catch{/* safe stale journal is compared on next open */}}
 function getJournal(owner:string):Draft|null{try{const raw=localStorage.getItem(journalKey(owner));if(!raw)return null;const d=JSON.parse(raw) as Draft;return uuid(d.id)&&Number.isSafeInteger(d.revision)&&typeof d.title==='string'&&typeof d.content==='string'&&typeof d.category==='string'?d:null;}catch{return null;}}
 function download(name:string,content:string){const url=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function focusMode(value:boolean){root!.dataset.focus=String(value);el<HTMLButtonElement>('focus').setAttribute('aria-pressed',String(value));el('focus').textContent=value?'Exit focus':'Focus writing';}
 function stats(){el('count').textContent=body.value.trim()?body.value.trim().split(/\s+/u).length+' words':'0 words';}
 function renderList(){
  const categories=[...new Set(notes.map(n=>n.category).filter(Boolean))].sort();const prior=filter.value;
  filter.replaceChildren(new Option('All categories',''),...categories.map(c=>new Option(c,c)));filter.value=categories.includes(prior)?prior:'';
  root!.querySelector('#hn-categories')!.replaceChildren(...categories.map(c=>new Option(c,c)));
  list.replaceChildren();
  for(const n of findNotes(notes,search.value,view,filter.value)){
   const button=document.createElement('button');button.type='button';button.dataset.id=n.id;button.setAttribute('aria-current',String(n.id===active?.id));
   const label=document.createElement('strong');label.textContent=(n.pinnedAt!==null?'★ ':'')+noteTitle(n);
   const preview=document.createElement('span');preview.textContent=n.content.trim().replace(/\s+/g,' ').slice(0,120)||'Empty note';
   const date=document.createElement('span');date.textContent=new Date(n.updatedAt).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
   button.append(label,preview,date);button.addEventListener('click',()=>void select(n.id));list.append(button);
  }
  if(!list.children.length){const p=document.createElement('p');p.textContent=search.value?'No matching notes.':view==='active'?'No notes yet.':view==='archive'?'Archive is empty.':'Trash is empty.';list.append(p);}
 }
 function enable(){
  const editable=!!active&&active.trashedAt===null&&!!store&&allowed()&&!busy&&!blocked;
  title.readOnly=category.readOnly=body.readOnly=!editable;
  for(const k of ['new','start','import'])el<HTMLButtonElement>(k).disabled=busy||!store||!allowed()||blocked;
  for(const k of ['pin','archive','trash','restore'])el<HTMLButtonElement>(k).disabled=!active||busy||blocked||!allowed();
  el('recovery').hidden=!blocked;el<HTMLButtonElement>('retry').hidden=!blocked;
 }
 function show(n:HubNote|null){
  active=n;dirty=false;blocked=false;writing.hidden=!n;empty.hidden=!!n;root!.dataset.editing=String(!!n);
  title.value=n?.title??'';category.value=n?.category??'';body.value=n?.content??'';
  el('date').textContent=n?new Date(n.updatedAt).toLocaleDateString():'';stats();
  el('pin').textContent=n?.pinnedAt!==null&&n?.pinnedAt!==undefined?'Unpin':'Pin';
  const inactive=!!n&&(n.archivedAt!==null||n.trashedAt!==null);
  el('restore').hidden=!inactive;el('archive').hidden=inactive;el('pin').hidden=inactive;el('trash').hidden=!!n&&n.trashedAt!==null;
  saveLabel.textContent='Saved on this device';enable();renderList();
 }
 async function refresh(repo:HubNotesRepository,ticket:number){const value=await repo.list();if(ticket===epoch&&store===repo&&allowed()){notes=value;renderList();}}
 async function flush():Promise<boolean>{
  clearTimeout(timer);
  if(flight){await flight;if(!dirty)return !blocked;return flush();}
  if(!dirty)return !blocked;
  if(!store||!active||!allowed()||blocked)return false;
  const repo=store,ticket=epoch,n=active,d=text();saveLabel.textContent='Saving…';
  const operation=(async()=>{try{
   const next=await repo.update(n.id,d,n.revision);
   if(ticket!==epoch||repo!==store||!allowed())return false;
   active=next;dirty=title.value!==d.title||body.value!==d.content||category.value!==d.category;
   if(dirty)journal();else clearJournal(repo.scope);
   saveLabel.textContent=dirty?'Saving…':'Saved on this device';
   notes=notes.map(x=>x.id===next.id?next:x);renderList();announce();if(sync){status.textContent='Saved locally · sync pending.';sync.schedule();}return true;
  }catch(e){if(ticket===epoch){blocked=true;saveLabel.textContent=e instanceof Error?e.message:'Unable to save';enable();}return false;}})();
  flight=operation;const ok=await operation;if(flight===operation)flight=null;
  if(ok&&dirty&&ticket===epoch)return flush();
  return ok;
 }
 function announce(){window.dispatchEvent(new Event('hub:native-notes-changed'));try{const c=new BroadcastChannel('thiepn-hub-native-notes-changed');c.postMessage('changed');c.close();}catch{/* search refreshes on open */}}
 function changed(){if(!active||!store||!allowed()||blocked)return;dirty=true;stats();journal();saveLabel.textContent='Unsaved changes';clearTimeout(timer);timer=setTimeout(()=>void flush(),180);}
 async function select(id:string){
  if(busy||!store||!allowed()||!await flush()||busy||!store||!allowed())return;
  const n=notes.find(x=>x.id===id);if(n)show(n);
 }
 async function create(initial?:Pick<HubNote,'title'|'content'|'category'>){
  if(busy||!store||!allowed()||!await flush()||busy||!store||!allowed())return;
  const repo=store,ticket=epoch;busy=true;enable();
  try{const n=await repo.create(initial);if(ticket!==epoch||repo!==store||!allowed())return;view='active';search.value='';filter.value='';updateViews();await refresh(repo,ticket);if(ticket!==epoch)return;show(n);title.focus();announce();if(sync){status.textContent='Saved locally · sync pending.';sync.schedule();}}
  catch(e){if(ticket===epoch)status.textContent=e instanceof Error?e.message:'Cannot create note';}
  finally{if(ticket===epoch){busy=false;enable();}}
 }
 function updateViews(){root!.querySelectorAll<HTMLButtonElement>('[data-hn-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hnView===view)));}
 async function lifecycle(action:'pin'|'archive'|'trash'|'restore'){
  if(busy||!store||!active||!allowed()||!await flush()||busy||!store||!active||!allowed())return;
  const repo=store,ticket=epoch,n=active,t=Date.now();busy=true;enable();
  try{const patch=action==='pin'?{pinnedAt:n.pinnedAt===null?t:null}:action==='archive'?{archivedAt:t}:action==='trash'?{trashedAt:t}:{trashedAt:null,archivedAt:null};
   const result=await repo.update(n.id,patch,n.revision);if(ticket!==epoch||!allowed())return;
   notes=notes.map(x=>x.id===result.id?result:x);show(action==='pin'?result:null);focusMode(false);announce();if(sync){status.textContent='Saved locally · sync pending.';sync.schedule();}
  }catch(e){if(ticket===epoch){status.textContent=e instanceof Error?e.message:'Cannot change note';if(e instanceof NoteRevisionConflict)await refresh(repo,ticket);}}
  finally{if(ticket===epoch){busy=false;enable();}}
 }
 async function start(){
  const ticket=++epoch;clearTimeout(timer);migration=null;lastBatch=null;el('migration-rows').replaceChildren();el('migration-status').textContent='No preview yet.';el('commit').hidden=el('rollback').hidden=true;el<HTMLInputElement>('backup').value='';sync?.stop();sync=null;el('sync').hidden=true;
  // Keep pending text in the old owner's synchronous journal; never rebind it.
  if(dirty&&store&&active)journal();
  const old=store;store=null;old?.close();active=null;notes=[];dirty=false;blocked=false;busy=false;flight=null;
  title.value=body.value=category.value=search.value='';filter.replaceChildren(new Option('All categories',''));list.replaceChildren();layout.hidden=true;focusMode(false);
  const owner=scope();if(!owner){status.textContent='Notes hidden while Hub privacy or identity is unavailable.';return;}
  const repo=new HubNotesRepository(owner);
  try{await repo.open();if(ticket!==epoch||scope()!==owner){repo.close();return;}
   notes=await repo.list();if(ticket!==epoch||scope()!==owner){repo.close();return;}
   store=repo;layout.hidden=false;status.textContent=owner==='guest'?'Saved on this device · sign in to sync Notes.':'Saved on this device · checking account sync…';
   view='active';updateViews();show(null);
   const receipts=await repo.migrationReceipts();if(ticket!==epoch)return;lastBatch=receipts.filter(r=>!r.rolledBack).sort((a,b)=>b.importedAt-a.importedAt)[0]?.batch??null;el('rollback').hidden=!lastBatch;
   const pending=getJournal(owner);
   if(pending){const n=notes.find(x=>x.id===pending.id);
    if(n&&n.title===pending.title&&n.content===pending.content&&n.category===pending.category)clearJournal(owner);
    else if(n){show(n);title.value=pending.title;body.value=pending.content;category.value=pending.category;stats();dirty=true;blocked=n.revision!==pending.revision;enable();saveLabel.textContent=blocked?'Draft recovered; save as a separate note.':'Recovered unsaved draft';if(!blocked)void flush();}
   }
   const linked=location.hash.match(/^#note=([a-f0-9-]{36})$/i)?.[1];
   if(linked&&!dirty&&!blocked){const n=notes.find(x=>x.id===linked&&x.trashedAt===null);if(n){view=n.archivedAt===null?'active':'archive';updateViews();show(n);}}
   if(owner.startsWith('user:')){
    const account=owner.slice(5);el('sync').hidden=false;
    const current=()=>ticket===epoch&&store===repo&&scope()===owner;
    sync=new NotesSync({owner:account,store:repo,transport:nativeNotesTransport(account),
     canApply:()=>current()&&!dirty&&!blocked&&!busy&&!flight,
     status:message=>{if(current())status.textContent=message;},
     changed:async()=>{const value=await repo.list();if(!current())return;notes=value;
      const selected=active&&notes.find(n=>n.id===active?.id);
      if(!dirty&&!busy&&!blocked&&selected&&selected.revision!==active?.revision){show(selected);}else renderList();announce();
     }});
    sync.schedule(0);
   }
  }catch(e){repo.close();if(ticket===epoch)status.textContent=e instanceof Error?e.message:'Notes storage is unavailable.';}
 }
 function authorityChange(){const next=shell!.dataset.calendarPrivate+'|'+hubIdentity.status+'|'+(hubIdentity.status==='signed-in'?hubIdentity.id:'');if(next===authority)return;authority=next;void start();}
 for(const field of [title,category,body])field.addEventListener('input',changed);
 search.addEventListener('input',renderList);filter.addEventListener('change',renderList);
 root.querySelectorAll<HTMLButtonElement>('[data-hn-view]').forEach(b=>b.addEventListener('click',()=>void(async()=>{if(!await flush())return;view=b.dataset.hnView as NoteView;show(null);updateViews();})()));
 for(const k of ['new','start'])el(k).addEventListener('click',()=>void create());
 for(const k of ['pin','archive','trash','restore'] as const)el(k).addEventListener('click',()=>void lifecycle(k));
 el('back').addEventListener('click',()=>void(async()=>{if(await flush()){show(null);focusMode(false);}})());
 el('focus').addEventListener('click',()=>{focusMode(root.dataset.focus!=='true');body.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.dataset.focus==='true'){e.preventDefault();focusMode(false);el('focus').focus();}});
 el('export').addEventListener('click',()=>{if(active&&allowed())download(markdownFilename({...active,...text()}),'# '+(title.value||'Untitled')+'\n\n'+body.value);});
 el('import').addEventListener('click',()=>file.click());
 file.addEventListener('change',()=>void(async()=>{const chosen=file.files?.[0],ticket=epoch;file.value='';if(!chosen||!allowed())return;
  if(chosen.size>MAX_NOTE_BYTES){status.textContent='File exceeds the 2 MiB note limit.';return;}
  try{const content=await chosen.text();if(ticket===epoch&&allowed())await create({title:chosen.name.replace(/\.(md|markdown|txt)$/i,'').slice(0,500),content,category:''});}catch{status.textContent='Could not read Markdown file.';}
 })());
 el('copy').addEventListener('click',()=>void(async()=>{if(!store||!active||!allowed()||busy)return;const repo=store,ticket=epoch,d=text();busy=true;enable();
  try{const n=await repo.create(d);if(ticket!==epoch||!allowed())return;clearJournal(repo.scope);await refresh(repo,ticket);if(ticket===epoch){show(n);announce();if(sync){status.textContent='Saved locally · sync pending.';sync.schedule();}}}
  catch(e){if(ticket===epoch)status.textContent=e instanceof Error?e.message:'Cannot save copy';}
  finally{if(ticket===epoch){busy=false;enable();}}
 })());
 el('retry').addEventListener('click',()=>{if(!blocked||!allowed())return;blocked=false;enable();void flush();});
 async function previewMigration(candidates:MigrationCandidate[],ticket:number,repo:HubNotesRepository){
  const plan=await repo.previewMigration(candidates);if(ticket!==epoch||repo!==store||!allowed())return;
  migration={candidates,plan};el('migration-status').textContent=migrationSummary(plan);
  const rows=el('migration-rows');rows.replaceChildren();for(const row of plan.rows.slice(0,100)){const p=document.createElement('p');p.textContent=(row.note?.title||row.sourceId)+' · '+row.status+(row.reason?' · '+row.reason:'');rows.append(p);}
  if(plan.rows.length>100){const p=document.createElement('p');p.textContent='Showing first 100 of '+plan.rows.length+' records; counts include all.';rows.append(p);}
  el('commit').hidden=plan.ready===0;
 }
 async function prepareMigration(load:()=>Promise<MigrationCandidate[]>){
  if(!store||!allowed()||busy||!await flush())return;
  const repo=store,ticket=epoch;busy=true;enable();migration=null;el('commit').hidden=true;el('migration-rows').replaceChildren();
  try{await previewMigration(await load(),ticket,repo);}catch(e){if(ticket===epoch)el('migration-status').textContent=e instanceof Error?e.message:'Preview failed';}
  finally{if(ticket===epoch){busy=false;enable();}}
 }
 async function readQuickCandidates(){const owner=scope();if(!owner)throw Error('Workspace hidden');const source=new WorkspaceStore(owner);try{await source.open();return quickCandidates((await source.load())?.notes??[]);}finally{source.close();}}
 el('preview-quick').addEventListener('click',()=>void prepareMigration(readQuickCandidates));
 el<HTMLInputElement>('backup').addEventListener('change',()=>{const file=el<HTMLInputElement>('backup').files?.[0];el<HTMLInputElement>('backup').value='';if(file)void prepareMigration(async()=>{if(file.size>MAX_MIGRATION_BYTES)throw Error('Backup exceeds 64 MiB preview limit. Keep the original backup.');return legacyCandidates(JSON.parse(await file.text()));});});
 el('commit').addEventListener('click',()=>void(async()=>{if(!store||!migration||busy||!allowed()||!await flush())return;const repo=store,ticket=epoch,p=migration;busy=true;enable();
  try{if(p.candidates.some(c=>c.source==='hub-quick')&&JSON.stringify(await readQuickCandidates())!==JSON.stringify(p.candidates))throw Error('Quick notes changed. Preview again before importing.');const batch=await repo.commitMigration(p.candidates,p.plan,()=>ticket===epoch&&store===repo&&allowed());if(ticket!==epoch)return;lastBatch=batch;el('rollback').hidden=false;await refresh(repo,ticket);if(ticket!==epoch)return;el('migration-status').textContent=p.plan.ready+' notes imported. Originals unchanged.';migration=null;el('commit').hidden=true;el('migration-rows').replaceChildren();announce();sync?.schedule();}
  catch(e){if(ticket===epoch){el('migration-status').textContent=e instanceof Error?e.message:'Import failed';migration=null;el('commit').hidden=true;}}
  finally{if(ticket===epoch){busy=false;enable();}}
 })());
 el('rollback').addEventListener('click',()=>void(async()=>{if(!store||!lastBatch||busy||!allowed()||!await flush())return;const repo=store,ticket=epoch,batch=lastBatch;busy=true;enable();
  try{const count=await repo.rollbackMigration(batch,()=>ticket===epoch&&store===repo&&allowed());if(ticket!==epoch)return;await refresh(repo,ticket);if(ticket!==epoch)return;show(null);el('migration-status').textContent=count+' unchanged imported notes moved to Trash. Edited notes and originals retained.';el('rollback').hidden=true;lastBatch=null;announce();sync?.schedule();}
  catch(e){if(ticket===epoch)el('migration-status').textContent=e instanceof Error?e.message:'Rollback failed';}
  finally{if(ticket===epoch){busy=false;enable();}}
 })());
 window.addEventListener('hashchange',()=>{const id=location.hash.match(/^#note=([a-f0-9-]{36})$/i)?.[1];if(id&&store&&allowed())void(async()=>{if(!await flush())return;const n=notes.find(x=>x.id===id&&x.trashedAt===null);if(n){view=n.archivedAt===null?'active':'archive';updateViews();show(n);}})();});
 // Captures from the shared shell update this page without replacing an unsaved draft.
 window.addEventListener('hub:native-notes-captured',()=>{if(store&&allowed()){void refresh(store,epoch);sync?.schedule();}});
 el('sync').addEventListener('click',()=>void(async()=>{if(await flush())await sync?.flush();})());
 window.addEventListener('online',()=>sync?.schedule(0));
 window.addEventListener('focus',()=>sync?.schedule());
 window.addEventListener('hub:before-account-navigation',e=>{(e as CustomEvent<{wait(p:Promise<void>):void}>).detail.wait(flush().then(ok=>{if(!ok&&!journal())throw Error('Export unsaved Notes edits before switching accounts.');}));});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync?.schedule();});
 const poll=setInterval(()=>{if(!document.hidden)sync?.schedule(0);},60_000);
 window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(poll);sync?.stop();}});
 window.addEventListener('hub:identity',authorityChange);new MutationObserver(authorityChange).observe(shell,{attributes:true,attributeFilter:['data-calendar-private']});
 window.addEventListener('beforeunload',e=>{if(dirty){journal();e.preventDefault();e.returnValue='';}});
 window.addEventListener('pagehide',()=>{if(dirty)journal();});
 authorityChange();
}
