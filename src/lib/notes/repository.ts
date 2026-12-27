import {newNote,patchNote,uuid,validateNote,type HubNote,type NotePatch} from './model';
export class NoteRevisionConflict extends Error {constructor(){super('This note changed in another tab. Your draft is preserved; save it as a separate note.');}}
export class HubNotesRepository {
 private db:IDBDatabase|null=null;
 constructor(readonly scope:string){if(scope!=='guest'&&!(scope.startsWith('user:')&&uuid(scope.slice(5))))throw Error('Invalid Notes owner');}
 async open(){this.db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const r=indexedDB.open('thiepn-hub-notes-v1',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('notes');};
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
 close(){this.db?.close();this.db=null;}
}
