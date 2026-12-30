import {describe,it,expect} from 'vitest';
import {newNote,patchNote,type HubNote} from '../../src/lib/notes/model';
import {NotesSync,parseHeads,parseReceipt,parseRemote,type NotesTransport,type NotesSyncStore} from '../../src/lib/notes/sync';
import type {NoteBaseline} from '../../src/lib/notes/repository';
const owner='11111111-1111-4111-8111-111111111111',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
function fixture(){
 const records=new Map<string,{version:number;note:HubNote}>();let fail=false,lost=false,pushes=0;
 const transport:NotesTransport={
  async list(after){if(fail)throw Error('offline');return {owner,items:[...records].sort(([a],[b])=>a.localeCompare(b)).filter(([id])=>!after||id>after).map(([id,r])=>({id,version:r.version}))};},
  async read(id){return {owner,id,...records.get(id)};},
  async push(note,base){pushes++;const old=records.get(note.id),v=old?.version??0;if(v!==base)return {owner,id:note.id,status:'conflict',version:v};records.set(note.id,{version:v+1,note:structuredClone(note)});if(lost){lost=false;throw Error('lost response');}return {owner,id:note.id,status:'applied',version:v+1};},
 };
 return {records,transport,offline:(v:boolean)=>{fail=v;},lose:()=>{lost=true;},pushes:()=>pushes};
}
function device(api:ReturnType<typeof fixture>){
 const notes=new Map<string,HubNote>(),meta=new Map<string,NoteBaseline>();let status='',editable=true,closed=false;
 const store:NotesSyncStore={
  scope:'user:'+owner,async list(){return [...notes.values()];},async baselines(){return [...meta.values()];},
  async acknowledge(n,version){meta.set(n.id,{id:n.id,remoteVersion:version,localRevision:n.revision});},
  async applyRemote(n,version,expected,conflict){const current=notes.get(n.id);if(current?.revision!==expected?.revision)return false;if(conflict&&current){const copy=newNote('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',100,{title:current.title+' (conflict copy)',content:current.content,category:current.category});notes.set(copy.id,copy);}const next={...n,revision:(current?.revision??0)+1};notes.set(n.id,next);await store.acknowledge(next,version);return true;}
 };
 const engine=new NotesSync({owner,store,transport:api.transport,canApply:()=>editable&&!closed,changed:async()=>{},status:s=>{status=s;},lock:async work=>work()});
 return {notes,meta,engine,store,status:()=>status,editable:(v:boolean)=>{editable=v;},stop:()=>{closed=true;engine.stop();}};
}
describe('native Notes sync N03',()=>{
 it('syncs new notes and offline edits between devices without uploading unchanged records',async()=>{
  const api=fixture(),a=device(api),b=device(api);a.notes.set(id,newNote(id,10,{title:'Daily',content:'한국어',category:'Study'}));
  await a.engine.flush();await b.engine.flush();expect(b.notes.get(id)?.content).toBe('한국어');expect(api.pushes()).toBe(1);
  api.offline(true);b.notes.set(id,patchNote(b.notes.get(id)!,{content:'Offline'},20));await b.engine.flush();expect(b.status()).toContain('Saved locally');
  api.offline(false);await b.engine.flush();await a.engine.flush();expect(a.notes.get(id)?.content).toBe('Offline');expect(api.pushes()).toBe(2);
  a.stop();b.stop();
 });
 it('preserves both concurrent versions and uploads conflict copy',async()=>{
  const api=fixture(),a=device(api),b=device(api);a.notes.set(id,newNote(id,10));await a.engine.flush();await b.engine.flush();
  a.notes.set(id,patchNote(a.notes.get(id)!,{content:'first'},20));b.notes.set(id,patchNote(b.notes.get(id)!,{content:'second'},20));
  await a.engine.flush();await b.engine.flush();expect([...b.notes.values()].map(n=>n.content).sort()).toEqual(['first','second']);
  await b.engine.flush();expect(api.records.size).toBe(2);await a.engine.flush();expect(a.notes.size).toBe(2);a.stop();b.stop();
 });
 it('recovers a lost receipt by comparing payload without duplicate writes',async()=>{
  const api=fixture(),a=device(api);a.notes.set(id,newNote(id,10));api.lose();await a.engine.flush();expect(a.meta.size).toBe(0);await a.engine.flush();
  expect(a.meta.get(id)?.remoteVersion).toBe(1);expect(api.records.size).toBe(1);expect(api.pushes()).toBe(1);a.stop();
 });
 it('does not resurrect deleted cloud history or write while editor is busy',async()=>{
  const api=fixture(),a=device(api);a.notes.set(id,newNote(id,10));a.editable(false);await a.engine.flush();expect(api.records.size).toBe(0);a.editable(true);await a.engine.flush();api.records.clear();
  await a.engine.flush();expect(a.status()).toContain('history changed');expect(a.notes.size).toBe(1);expect(api.records.size).toBe(0);a.stop();
 });
 it('rejects cross-owner, invalid index sequence, wrong note, and forged receipt',()=>{
  expect(()=>parseHeads({owner:'other',items:[]},owner,null)).toThrow();
  expect(()=>parseHeads({owner,items:[{id,version:1},{id,version:1}]},owner,null)).toThrow();
  expect(()=>parseRemote({owner,id,version:1,note:newNote('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',1)},owner,id)).toThrow();
  expect(()=>parseReceipt({owner,id,status:'applied',version:7},owner,id,1)).toThrow();
 });
 it('stops a late response after owner switch',async()=>{
  const api=fixture(),a=device(api);a.notes.set(id,newNote(id,10));let resolve!:(v:unknown)=>void,started!:(v:void)=>void;
  const entered=new Promise<void>(r=>started=r);api.transport.push=async()=>{started();return new Promise(r=>resolve=r);};
  const pending=a.engine.flush();await entered;a.stop();resolve({owner,id,status:'applied',version:1});await pending;expect(a.meta.size).toBe(0);
 });
});
