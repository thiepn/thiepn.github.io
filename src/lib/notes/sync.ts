import {uuid,validateNote,type HubNote} from './model';
import type {NoteBaseline} from './repository';
export interface NoteHead {id:string;version:number}
export interface NoteRemote extends NoteHead {note:HubNote}
export interface NotesTransport {
 list(after:string|null,signal:AbortSignal):Promise<unknown>;
 read(id:string,signal:AbortSignal):Promise<unknown>;
 push(note:HubNote,base:number,signal:AbortSignal):Promise<unknown>;
}
export interface NotesSyncStore {
 scope:string; list():Promise<HubNote[]>;baselines():Promise<NoteBaseline[]>;
 acknowledge(note:HubNote,version:number):Promise<void>;
 applyRemote(note:HubNote,version:number,expected:HubNote|undefined,conflict:boolean):Promise<boolean>;
}
const version=(v:unknown):v is number=>Number.isSafeInteger(v)&&typeof v==='number'&&v>=1;
const valid=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
function owned(value:unknown,owner:string){if(!valid(value)||value.owner!==owner)throw Error('Invalid Notes sync response.');return value;}
export function parseHeads(value:unknown,owner:string,after:string|null):NoteHead[]{
 const v=owned(value,owner);if(!Array.isArray(v.items)||v.items.length>200)throw Error('Invalid Notes index.');
 let previous=after??'';return v.items.map(item=>{if(!valid(item)||!uuid(item.id)||item.id<=previous||!version(item.version))throw Error('Invalid Notes index.');previous=item.id;return {id:item.id,version:item.version};});
}
export function parseRemote(value:unknown,owner:string,id:string):NoteRemote{
 const v=owned(value,owner);if(v.id!==id||!version(v.version))throw Error('Invalid remote note.');
 const note=validateNote(v.note);if(note.id!==id)throw Error('Invalid remote note identity.');
 // Whitelist fields; do not persist unexpected backend properties.
 const {type,title,content,category,createdAt,updatedAt,pinnedAt,archivedAt,trashedAt,revision}=note;
 return {id,version:v.version,note:{id,type,title,content,category,createdAt,updatedAt,pinnedAt,archivedAt,trashedAt,revision}};
}
export function sameNote(a:HubNote,b:HubNote){return a.id===b.id&&a.type===b.type&&a.title===b.title&&a.content===b.content&&a.category===b.category&&a.createdAt===b.createdAt&&a.updatedAt===b.updatedAt&&a.pinnedAt===b.pinnedAt&&a.archivedAt===b.archivedAt&&a.trashedAt===b.trashedAt;}
export function parseReceipt(value:unknown,owner:string,id:string,base:number){
 const v=owned(value,owner);if(v.id!==id||!version(v.version)||!['applied','conflict'].includes(String(v.status))||(v.status==='applied'&&v.version!==base+1)||(v.status==='conflict'&&v.version<=base))throw Error('Invalid Notes write receipt.');
 return {status:v.status as 'applied'|'conflict',version:v.version};
}
export interface NotesSyncOptions {
 owner:string;store:NotesSyncStore;transport:NotesTransport;canApply():boolean;
 changed():Promise<void>;status(message:string):void;
 lock?:(work:()=>Promise<void>)=>Promise<void>;
}
export class NotesSync {
 private controller=new AbortController();private timer:ReturnType<typeof setTimeout>|undefined;private flight:Promise<void>|null=null;private stopped=false;private requested=false;private conflictCount=0;private retryRounds=0;
 constructor(private o:NotesSyncOptions){if(o.store.scope!=='user:'+o.owner||!uuid(o.owner))throw Error('Notes sync requires an account owner.');}
 stop(){this.stopped=true;this.controller.abort();clearTimeout(this.timer);}
 schedule(delay=900){if(this.stopped)return;clearTimeout(this.timer);this.timer=setTimeout(()=>void this.flush(),delay);}
 async flush(){
  if(this.stopped)return;
  if(this.flight){this.requested=true;return this.flight;}
  const lock=this.o.lock??(async work=>{if(!navigator.locks)throw Error('Saved locally · sync needs browser storage coordination.');await navigator.locks.request('hub-native-notes:'+this.o.owner,{signal:this.controller.signal},work);});
  this.flight=lock(async()=>{try{await this.reconcile();}catch{if(!this.stopped)this.o.status('Saved locally · sync unavailable. Retry when connected.');}}).catch(()=>{if(!this.stopped)this.o.status('Saved locally · sync paused.');}).finally(()=>{this.flight=null;if(this.requested&&!this.stopped){this.requested=false;this.schedule(100);}});
  await this.flight;
 }
 private async reconcile(){
  const {owner,store,transport,canApply,changed,status}=this.o,signal=this.controller.signal;
  if(this.stopped)return;
  if(!canApply()){status('Saved locally · finish editing to sync.');return;}
  status('Syncing Notes…');
  const heads=new Map<string,number>();let after:string|null=null;
  for(let page=0;;page++){
   if(page>50)throw Error('Notes index limit exceeded.');
   const rows=parseHeads(await transport.list(after,signal),owner,after);if(this.stopped)return;
   for(const row of rows)heads.set(row.id,row.version);
   if(rows.length<200)break;after=rows.at(-1)!.id;
  }
  const baseline=new Map((await store.baselines()).map(b=>[b.id,b]));
  const local=new Map((await store.list()).map(n=>[n.id,n]));
  // Never silently resurrect a server-deleted record or roll back its history.
  for(const b of baseline.values())if(!heads.has(b.id)||heads.get(b.id)!<b.remoteVersion){status('Cloud Notes history changed · device copies preserved.');return;}
  let changedLocal=false,followUp=false;
  for(const id of new Set([...local.keys(),...heads.keys()])){
   if(this.stopped)return;
   if(!canApply()){if(changedLocal)await changed();status('Saved locally · finish editing to sync.');return;}
   const n=local.get(id),b=baseline.get(id),h=heads.get(id);
   if(n&&h!==undefined&&b?.remoteVersion===h&&b.localRevision===n.revision)continue;
   if(n&&(h===undefined||b?.remoteVersion===h)){
    const base=h??0,receipt=parseReceipt(await transport.push(n,base,signal),owner,id,base);
    if(this.stopped)return;
    if(receipt.status==='conflict'){followUp=true;continue;}
    await store.acknowledge(n,receipt.version);continue;
   }
   if(h===undefined)continue;
   const remote=parseRemote(await transport.read(id,signal),owner,id);
   if(this.stopped)return;
   if(remote.version<h)throw Error('Cloud Notes history regressed.');
   if(n&&sameNote(n,remote.note)){await store.acknowledge(n,remote.version);continue;}
   if(!canApply()){if(changedLocal)await changed();status('Saved locally · finish editing to sync.');return;}
   const conflict=!!n&&(!b||b.localRevision!==n.revision);
   if(await store.applyRemote(remote.note,remote.version,n,conflict)){changedLocal=true;if(conflict){this.conflictCount++;followUp=true;}await changed();changedLocal=false;}
   else followUp=true;
  }
  if(this.stopped)return;
  if(changedLocal)await changed();
  const finalBaseline=new Map((await store.baselines()).map(b=>[b.id,b.localRevision]));
  if(this.stopped)return;
  const finalNotes=await store.list();
  if(this.stopped)return;
  if(!canApply()){status('Saved locally · finish editing to sync.');return;}
  followUp ||= finalNotes.some(n=>finalBaseline.get(n.id)!==n.revision);
  if(followUp){if(++this.retryRounds>3){this.retryRounds=0;status('Saved locally · changes pending. Retry sync.');return;}status(this.conflictCount?'Both versions preserved · syncing conflict copies…':'Notes changed · checking again…');this.schedule(900);return;}
  this.retryRounds=0;
  status(this.conflictCount?'Synced · both versions preserved in conflict copies.':'Notes synced with your account.');
 }
}
