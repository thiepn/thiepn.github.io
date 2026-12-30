// Disposable PostgreSQL/WASM database. Never connects to a hosted project.
// Run: npm install --prefix /tmp/hub-n03-pg --no-audit --no-fund @electric-sql/pglite@0.3.15
// PGLITE_MODULE=/tmp/hub-n03-pg/node_modules/@electric-sql/pglite/dist/index.js node tests/sql/hub-native-notes-n03.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
if(!process.env.PGLITE_MODULE)throw Error('Specify the disposable PGlite module path.');
const {PGlite}=await import(process.env.PGLITE_MODULE);
const db=new PGlite();
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
// Contract fixture for the existing Account-owned gate; production implementation is NOT replaced.
await db.exec(`
 create role anon; create role authenticated; create schema auth; create schema private;
 create table auth.users(id uuid primary key);
 insert into auth.users values('${a}'),('${b}');
 create function private.hub_workspace_owner(p_permission text default 'app_data.read') returns uuid
 language plpgsql security definer set search_path='' as $$
 declare u uuid:=nullif(current_setting('fixture.owner',true),'')::uuid;
 begin
 if u is null or current_setting('fixture.client',true) is distinct from 'hub' or current_setting('fixture.session',true) is distinct from 'active'
 or current_setting('fixture.connection',true) is distinct from 'connected' or current_setting('fixture.read',true) is distinct from 'granted'
 or (p_permission='app_data.write' and current_setting('fixture.write',true) is distinct from 'granted') then raise exception 'denied' using errcode='42501'; end if;
 return u;
 end $$;
 revoke all on schema private from public,anon,authenticated;
`);
await db.exec(await readFile(new URL('../../supabase/staged/hub_native_notes_n03.sql',import.meta.url),'utf8'));
let passed=0;
const check=async(name,fn)=>{await fn();passed++;console.log('PASS',name);};
async function actor(owner=a,overrides={}){
 await db.exec('reset role; set role authenticated');
 for(const [k,v] of Object.entries({owner,client:'hub',session:'active',connection:'connected',read:'granted',write:'granted',...overrides}))await db.query('select set_config($1,$2,false)',['fixture.'+k,v]);
}
const note={id,type:'text',title:'Reflection 한국어',content:'First',category:'Devotions',createdAt:1,updatedAt:1,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1};
const call=async(name,args=[],params=[])=> (await db.query('select public.'+name+'('+args.join(',')+') as result',params)).rows[0].result;
const list=()=>call('list_thiepn_hub_native_notes');
const read=(i=id)=>call('read_thiepn_hub_native_note',['$1::uuid'],[i]);
const push=(base,n=note)=>call('sync_thiepn_hub_native_note',['$1::uuid','$2::bigint','$3::jsonb'],[id,base,JSON.stringify(n)]);
try{
 await actor();
 await check('create, index and read exact owner record',async()=>{assert.deepEqual(await list(),{owner:a,items:[]});assert.equal((await push(0)).version,1);assert.deepEqual((await read()).note,note);assert.deepEqual((await list()).items,[{id,version:1}]);});
 await check('lost response identical retry is idempotent',async()=>{assert.deepEqual(await push(0),{owner:a,id,status:'applied',version:1});});
 await check('stale write cannot overwrite; valid CAS advances',async()=>{const n={...note,content:'Second',updatedAt:2,revision:2};assert.equal((await push(0,n)).status,'conflict');assert.equal((await read()).note.content,'First');assert.equal((await push(1,n)).version,2);assert.equal((await read()).note.content,'Second');});
 await check('wrong owner cannot read or change original',async()=>{await actor(b);assert.deepEqual((await list()).items,[]);await assert.rejects(read());assert.equal((await push(0,{...note,content:'Other owner'})).version,1);await actor(a);assert.equal((await read()).note.content,'Second');});
 await check('anonymous, other OAuth client, revoked session, denied grants reject',async()=>{
  await db.exec('reset role; set role anon');await assert.rejects(list());
  for(const overrides of [{client:'notes'},{session:'revoked'},{connection:'disconnected'},{read:'denied'},{owner:''}]){await actor(a,overrides);await assert.rejects(list());await assert.rejects(push(2));}
  await actor(a,{write:'denied'});await list();await assert.rejects(push(2));await actor();
 });
 await check('no direct table access and invalid data rejected',async()=>{
  await assert.rejects(db.query('select * from private.hub_native_notes'));
  for(const bad of [{...note,extra:true},{...note,id:b},{...note,revision:0},{...note,content:'x'.repeat(2097153)},{...note,title:'😀'.repeat(251)},{...note,archivedAt:2,pinnedAt:1},{...note,content:7},{...note,updatedAt:Number.MAX_SAFE_INTEGER},{...note,pinnedAt:Number.MAX_SAFE_INTEGER}])await assert.rejects(push(2,bad));
  assert.equal((await read()).version,2);
 });
 await check('trash lifecycle sync and FK cascade only on account deletion',async()=>{
  const n={...note,trashedAt:3,updatedAt:3,revision:3};assert.equal((await push(2,n)).version,3);assert.equal((await read()).note.trashedAt,3);
  await db.exec('reset role');await db.query('delete from auth.users where id=$1',[a]);assert.equal((await db.query('select count(*)::int as count from private.hub_native_notes where user_id=$1',[a])).rows[0].count,0);
  assert.equal((await db.query('select count(*)::int as count from private.hub_native_notes where user_id=$1',[b])).rows[0].count,1);
 });
 console.log(passed+' SQL contract groups passed.');
}finally{await db.close();}
