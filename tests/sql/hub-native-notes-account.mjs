// Isolated integration against Account's actual PR #83 authorization source.
// ACCOUNT_SQL_ROOT must point at the pinned Account source tree (not a database).
// PGLITE_MODULE is the free, local @electric-sql/pglite entry point.
// Example: ACCOUNT_SQL_ROOT=../account-isolated PGLITE_MODULE=../n03-tools/node_modules/@electric-sql/pglite/dist/index.js node tests/sql/hub-native-notes-account.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(!process.env.ACCOUNT_SQL_ROOT||!process.env.PGLITE_MODULE)throw Error('Provide local pinned Account source and PGlite module paths.');
const paths={
 fixture:['supabase/tests/hub_workspace_fixture.sql','d6b9f4dfe5f9aff897c14b1c28a390b985c6f534'],
 migration:['supabase/migrations/20261013210742_hub_account_workspace_sync.sql','453a641843a818fdc8089f479bae7c8c96bbe7c5'],
 guard:['supabase/migrations/20261013215338_hub_connected_app_session_guard.sql','f01474d9c9bd3fa6f96b82a13c1cff44d6925936'],
 suite:['supabase/tests/hub_workspace_sync.sql','6b76a036044f6d7420a22d68b29cc2619ec81152'],
};
const source={};
for(const [key,[path,expected]] of Object.entries(paths)){
 const bytes=await readFile(resolve(process.env.ACCOUNT_SQL_ROOT,path));
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected,'Account blob changed: '+path);
 source[key]=bytes.toString('utf8');
}
const moduleUrl=pathToFileURL(resolve(process.env.PGLITE_MODULE));
const {PGlite}=await import(moduleUrl.href);
const {pgcrypto}=await import(new URL('contrib/pgcrypto.js',moduleUrl).href);
const db=new PGlite({extensions:{pgcrypto}}); // fresh in-memory database; no hosted connection possible
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const client='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',sa='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',sb='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
let passed=0;
const check=async(name,fn)=>{await fn();passed++;console.log('PASS',name);};
const call=async(name,args=[],params=[])=>(await db.query('select public.'+name+'('+args.join(',')+') as result',params)).rows[0].result;
const list=()=>call('list_thiepn_hub_native_notes');
const read=()=>call('read_thiepn_hub_native_note',['$1::uuid'],[id]);
const note={id,type:'text',title:'Isolated Account qualification',content:'First',category:'Study',createdAt:1,updatedAt:1,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1};
const push=(base,n=note)=>call('sync_thiepn_hub_native_note',['$1::uuid','$2::bigint','$3::jsonb'],[id,base,JSON.stringify(n)]);
const actor=async sub=>{await db.exec('reset role; set role authenticated');await claims(sub);};
const claims=async(sub,overrides={})=>{await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,aud:'authenticated',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600,session_id:sub===a?sa:sb,client_id:client,...overrides})]);};
const admin=async sql=>{await db.exec('reset role');await db.exec(sql);await actor(a);};
const deny=async()=>{for(const op of [list,read,()=>push(2)])await assert.rejects(op(),e=>e.code==='42501');};
try{
 // The original fixture guards a named disposable postgres database. PGlite's
 // in-memory database is named template1; adapt ONLY the database-name assertion.
 const database=(await db.query('select current_database() as name')).rows[0].name;
 assert.equal(database,'template1');
 await db.exec(source.fixture.replace("current_database()<>'hub_test'","current_database()<>'template1'"));
 await db.exec(source.migration);
 await db.exec(source.guard);
 await check('unchanged Account authorization/workspace/linked-app suite',()=>db.exec(source.suite.replace("current_database()<>'hub_test'","current_database()<>'template1'")));
 await db.exec(await readFile(new URL('../../supabase/staged/hub_native_notes_n03.sql',import.meta.url),'utf8'));
 await db.exec(`
 insert into auth.users(id) values ('${a}'),('${b}');
 insert into public.account_first_party_oauth_clients values ('${client}','hub',true,'https://thiepn.dev/home/auth/callback/');
 insert into auth.sessions values ('${sa}','${a}','${client}',null),('${sb}','${b}','${client}',null);
 insert into account_app_connections select id,'hub','connected' from auth.users;
 insert into account_app_grants select id,'hub',p,'granted' from auth.users cross join unnest(array['app_data.read','app_data.write']) p;
 `);
 await actor(a);
 await check('Account-derived owner, create/read/index and idempotent retry',async()=>{
  assert.deepEqual(await list(),{owner:a,items:[]});assert.equal((await push(0)).version,1);assert.equal((await push(0)).version,1);assert.deepEqual((await read()).note,note);
 });
 await check('CAS protects original; two-account isolation',async()=>{
  assert.equal((await push(0,{...note,content:'stale'})).status,'conflict');
  assert.equal((await push(1,{...note,content:'Second',updatedAt:2,revision:2})).version,2);
  await actor(b);assert.deepEqual((await list()).items,[]);await assert.rejects(read());await push(0,{...note,content:'Separate'});
  await actor(a);assert.equal((await read()).note.content,'Second');
 });
 await check('anonymous RPC, private tables and private gate are inaccessible',async()=>{
  await db.exec('reset role; set role anon');await assert.rejects(list(),e=>e.code==='42501');await actor(a);
  await assert.rejects(db.query('select * from private.hub_native_notes'),e=>e.code==='42501');
  await assert.rejects(db.query('select private.hub_workspace_owner()'),e=>e.code==='42501');
 });
 await check('wrong client, foreign session, invalid audience/role, expired token denied',async()=>{
  for(const claimsPatch of [{client_id:b},{session_id:sb},{aud:'anon'},{role:'anon'},{exp:1},{exp:'invalid'}]){await claims(a,claimsPatch);await deny();}
  await actor(a);
 });
 await check('revoked/expired session, connection and both grants enforced',async()=>{
  await admin(`update auth.sessions set not_after=now()-interval '1 day' where id='${sa}'`);await deny();
  await admin(`update auth.sessions set not_after=null where id='${sa}'; update account_app_connections set status='disconnected' where user_id='${a}'`);await deny();
  await admin(`update account_app_connections set status='connected'; update account_app_grants set status='revoked' where user_id='${a}' and permission_id='app_data.write'`);await list();await assert.rejects(push(2),e=>e.code==='42501');
  await admin(`update account_app_grants set status='granted'; update account_app_grants set status='revoked' where user_id='${a}' and permission_id='app_data.read'`);await deny();
  await admin("update account_app_grants set status='granted'");
 });
 await check('pending deletion, banned, anonymous and soft-deleted accounts denied',async()=>{
  await admin(`insert into account_deletion_requests values('${a}','pending')`);await deny();
  await admin(`delete from account_deletion_requests; update auth.users set banned_until=now()+interval '1 day' where id='${a}'`);await deny();
  await admin(`update auth.users set banned_until=null,is_anonymous=true where id='${a}'`);await deny();
  await admin(`update auth.users set is_anonymous=false,deleted_at=now() where id='${a}'`);await deny();
  await admin(`update auth.users set deleted_at=null where id='${a}'`);
 });
 await check('invalid payloads fail before write; other Account records untouched',async()=>{
  for(const n of [{...note,id:b},{...note,revision:0},{...note,updatedAt:Number.MAX_SAFE_INTEGER},{...note,extra:true}])await assert.rejects(push(2,n));
  assert.equal((await read()).version,2);assert.equal((await call('read_thiepn_hub_workspace')).revision,0);
  await actor(b);assert.equal((await read()).note.content,'Separate');await actor(a);
 });
 await check('trash then account deletion cascades only the deleted owner',async()=>{
  assert.equal((await push(2,{...note,trashedAt:3,updatedAt:3,revision:3})).version,3);assert.equal((await read()).note.trashedAt,3);
  await admin(`delete from auth.users where id='${a}'`);await deny();await actor(b);assert.equal((await read()).note.content,'Separate');
 });
 console.log(passed+' integration groups passed against pinned Account source. No hosted calls.');
}finally{await db.close();}
