import {planMigration,receiptKey,type MigrationCandidate,type MigrationPlan,type MigrationReceipt} from './migration';
import {newNote,patchNote,uuid,validateNote,type HubNote,type NotePatch} from './model';
export class NoteRevisionConflict extends Error {constructor(){super('This note changed in another tab. Your draft is preserved; save it as a separate note.');}}
export interface NoteBaseline {id:string;remoteVersion:number;localRevision:number}
export class HubNotesRepository {
 private db:IDBDatabase|null=null;
 constructor(readonly scope:string){if(scope!=='guest'&&!(scope.startsWith('user:')&&uuid(scope.slice(5))))throw Error('Invalid Notes owner');}
 async open(){this.db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const r=indexedDB.open('thiepn-hub-notes-v1',2);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('notes'))r.result.createObjectStore('notes');if(!r.result.objectStoreNames.contains('sync'))r.result.createObjectStore('sync');};
  r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other Hub tabs to open Notes.'));
 });}
 private table(mode:IDBTransactionMode){if(!this.db)throw Error('Notes storage is closed');return this.db.transaction('notes',mode);}
 private key(id:string){if(!uuid(id))throw Error('Invalid note identity');return this.scope+':'+id;}
 async list():Promise<HubNote[]>{return new Promise((resolve,reject)=>{
  const r=this.table('readonly').objectStore('notes').getAll(IDBKeyRange.bound(this.scope+':',this.scope+':\uffff'));
  r.onsuccess=()=>{try{resolve(r.result.map(validateNote));}catch(e){reject(e);}};r.onerror=()=>reject(r.error);
 });}
 async create(initial?:Pick<HubNote,'title'|'content'|'category'>):Promise<HubNote>{
  const n=newNote(crypto.randomUUID(),Date.now(),initial);
  return new Promise((resolve,reject)=>{const tx=this.table('readwrite');tx.objectStore('notes').add(n,this.key(n.id));tx.oncomplete=()=>resolve(n);tx.onabort=tx.onerror=()=>reject(tx.error??Error('Note not saved'));});
 }
 async update(id:string,patch:NotePatch,expected:number):Promise<HubNote>{
  return new Promise((resolve,reject)=>{const tx=this.table('readwrite'),t=tx.objectStore('notes'),r=t.get(this.key(id));let next:HubNote,reason:unknown;
   r.onsuccess=()=>{try{if(!r.result)throw new NoteRevisionConflict();const current=validateNote(r.result);if(current.revision!==expected)throw new NoteRevisionConflict();next=patchNote(current,patch,Date.now());if(next!==current)t.put(next,this.key(id));}catch(e){reason=e;tx.abort();}};
   tx.oncomplete=()=>resolve(next);tx.onabort=tx.onerror=()=>reject(reason??tx.error??Error('Note not saved'));
  });
 }
 /** A separate metadata store; upgrading never rewrites existing notes. */
 async baselines():Promise<NoteBaseline[]>{return new Promise((resolve,reject)=>{
  if(!this.db)throw Error('Notes storage is closed');
  const r=this.db.transaction('sync','readonly').objectStore('sync').getAll(IDBKeyRange.bound(this.scope+':',this.scope+':\uffff'));
  r.onsuccess=()=>{try{for(const b of r.result)if(!uuid(b.id)||!Number.isSafeInteger(b.remoteVersion)||b.remoteVersion<1||!Number.isSafeInteger(b.localRevision)||b.localRevision<1)throw Error('Notes sync metadata needs recovery');resolve(r.result);}catch(e){reject(e);}};r.onerror=()=>reject(r.error);
 });}
 async acknowledge(note:HubNote,remoteVersion:number):Promise<void>{return new Promise((resolve,reject)=>{
  if(!this.db)throw Error('Notes storage is closed');
  const tx=this.db.transaction('sync','readwrite'),t=tx.objectStore('sync'),key=this.key(note.id),r=t.get(key);
  r.onsuccess=()=>{if(r.result&&r.result.remoteVersion>remoteVersion){tx.abort();return;}t.put({id:note.id,remoteVersion,localRevision:note.revision},key);};
  tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error??Error('Notes sync acknowledgement failed'));
 });}
 /** Atomic CAS: a remote update can never overwrite a newer local edit.
  * If both sides changed, preserve the local version in a new active note. */
 async applyRemote(remote:HubNote,remoteVersion:number,expected:HubNote|undefined,conflict:boolean):Promise<boolean>{return new Promise((resolve,reject)=>{
  if(!this.db)throw Error('Notes storage is closed');
  const tx=this.db.transaction(['notes','sync'],'readwrite'),t=tx.objectStore('notes'),key=this.key(remote.id),r=t.get(key);let applied=false;
  r.onsuccess=()=>{try{
   const current=r.result?validateNote(r.result):undefined;
   if(current?.revision!==expected?.revision)return;
   const next=validateNote({...remote,revision:current?current.revision+1:1});
   if(conflict&&current){const suffix=' (conflict copy)';const copy=newNote(crypto.randomUUID(),Date.now(),{title:(current.title||'Untitled').slice(0,500-suffix.length)+suffix,content:current.content,category:current.category});t.add(copy,this.key(copy.id));}
   t.put(next,key);tx.objectStore('sync').put({id:next.id,remoteVersion,localRevision:next.revision},key);applied=true;
  }catch(e){tx.abort();reject(e);}};
  tx.oncomplete=()=>resolve(applied);tx.onerror=tx.onabort=()=>reject(tx.error??Error('Remote note was not saved'));
 });}
 private migrationPrefix(){return 'migration:'+this.scope+':';}
 async migrationReceipts():Promise<MigrationReceipt[]>{return new Promise((resolve,reject)=>{
  if(!this.db)throw Error('Notes storage is closed');
  const prefix=this.migrationPrefix(),r=this.db.transaction('sync').objectStore('sync').getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });}
 async previewMigration(candidates:readonly MigrationCandidate[]):Promise<MigrationPlan>{return planMigration(candidates,await this.list(),await this.migrationReceipts());}
 /** Recheck the exact preview in one transaction. Never modify a source record. */
 async commitMigration(candidates:readonly MigrationCandidate[],preview:MigrationPlan,allowed:()=>boolean):Promise<string>{return new Promise((resolve,reject)=>{
  if(!this.db||!allowed())throw Error('Notes owner changed.');
  const tx=this.db.transaction(['notes','sync'],'readwrite'),notes=tx.objectStore('notes'),meta=tx.objectStore('sync'),prefix=this.migrationPrefix(),batch=crypto.randomUUID(),importedAt=Date.now();
  const a=notes.getAll(IDBKeyRange.bound(this.scope+':',this.scope+':\uffff')),b=meta.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));let failure:unknown,committed=false;
  const finish=()=>{if(committed||a.readyState!=='done'||b.readyState!=='done')return;committed=true;try{
   if(!allowed())throw Error('Notes owner changed.');
   const plan=planMigration(candidates,a.result.map(validateNote),b.result);
   if(JSON.stringify(plan)!==JSON.stringify(preview))throw Error('Migration preview changed. Preview again before importing.');
   for(const row of plan.rows)if(row.status==='ready'&&row.note){const note=validateNote(row.note);notes.add(note,this.key(note.id));meta.add({source:row.source,sourceId:row.sourceId,note,batch,importedAt} satisfies MigrationReceipt,prefix+receiptKey(row.source,row.sourceId));}
  }catch(e){failure=e;tx.abort();}};
  a.onsuccess=finish;b.onsuccess=finish;tx.oncomplete=()=>resolve(batch);tx.onabort=tx.onerror=()=>reject(failure??tx.error??Error('Migration not committed'));
 });}
 /** Rollback is a recoverable trash operation, never a physical delete; edited records are skipped. */
 async rollbackMigration(batch:string,allowed:()=>boolean):Promise<number>{return new Promise((resolve,reject)=>{
  if(!this.db||!allowed()||!uuid(batch))throw Error('Notes owner changed.');
  const tx=this.db.transaction(['notes','sync'],'readwrite'),notes=tx.objectStore('notes'),meta=tx.objectStore('sync'),prefix=this.migrationPrefix();
  const r=meta.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));let count=0,reason:unknown;
  r.onsuccess=()=>{try{for(const receipt of r.result as MigrationReceipt[]){if(receipt.batch!==batch||receipt.rolledBack)continue;const get=notes.get(this.key(receipt.note.id));
   get.onsuccess=()=>{try{if(!allowed())throw Error('Notes owner changed.');if(!get.result)return;const current=validateNote(get.result);
    if(JSON.stringify(current)!==JSON.stringify(receipt.note))return;
    notes.put(patchNote(current,{trashedAt:Date.now()},Date.now()),this.key(current.id));meta.put({...receipt,rolledBack:true},prefix+receiptKey(receipt.source,receipt.sourceId));count++;
   }catch(e){reason=e;tx.abort();}};
  }}catch(e){reason=e;tx.abort();}};
  tx.oncomplete=()=>resolve(count);tx.onabort=tx.onerror=()=>reject(reason??tx.error??Error('Rollback not committed'));
 });}
 async capture(note:HubNote):Promise<HubNote>{return new Promise((resolve,reject)=>{
  const tx=this.table('readwrite'),t=tx.objectStore('notes'),key=this.key(note.id),r=t.get(key);let saved=note,reason:unknown;
  r.onsuccess=()=>{try{if(r.result){saved=validateNote(r.result);if(saved.title!==note.title||saved.content!==note.content)throw Error('Capture already saved and edited. Open Notes.');}else t.add(validateNote(note),key);}catch(e){reason=e;tx.abort();}};
  tx.oncomplete=()=>resolve(saved);tx.onabort=tx.onerror=()=>reject(reason??tx.error??Error('Capture not saved'));
 });}
 close(){this.db?.close();this.db=null;}
}
