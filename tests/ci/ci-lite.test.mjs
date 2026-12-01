import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
import {select,expectedCases,verifySelection} from '../../scripts/ci/ci-lite.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const policy=JSON.parse(read('config/ci/test-impact-v1.json'));
const baseline=JSON.parse(read('config/ci/baseline-v1.json'));
const spec=n=>'tests/studio/'+n+'.spec.ts';
const files=[...new Set([...baseline.quality.stages.at(-1).cases.map(c=>c.file),spec('directory')])];
const directory=['src/lib/directory.ts','src/pages/directory/index.astro','src/pages/search/index.astro','tests/unit/directory.test.ts',spec('directory')];
test('new Directory route, search entry and new test select the actual relevant current suites',()=>{
  const plan=select(directory,files,policy);
  assert.equal(plan.mode,'targeted');
  assert.deepEqual(plan.files,['directory','hub-approved-source-search','search-inbox'].map(spec).sort());
  assert(!plan.files.includes(spec('office-documents')));
  assert(!plan.files.includes(spec('hub-providers')));
  assert.throws(()=>select(directory,files.filter(f=>f!==spec('directory')),policy),/Required test suite missing/);
});
test('Office changes include Account and editor dependencies, not an unconditional full matrix',()=>{
  const plan=select(['src/lib/office/format.ts'],files,policy);
  assert.equal(plan.mode,'targeted');
  for(const name of ['office-documents','office-writing-first','hub-sync','connected-hub','hub-providers'])assert(plan.files.includes(spec(name)),name);
});
test('shared shell, security, unknown files, deletion/rename sources and CI changes expand conservatively',()=>{
  for(const path of ['src/styles/workspace.css','src/lib/hub-auth.ts','vendor/account-session/client.ts','src/lib/workspace/new-runtime.ts','src/components/workspace/WorkspaceShell.astro','package-lock.json','.github/workflows/development-ci.yml','supabase/migrations/new.sql','tests/studio/removed.spec.ts']){
    const plan=select([path],files,policy);assert.equal(plan.mode,'full',path);assert.equal(plan.files.length,files.length);
  }
  assert.equal(select(['src/lib/directory.ts','unknown.ts'],files,policy).mode,'full');
  assert.equal(select([],files,policy).mode,'full');
});
test('new test identities are required passes without editing a frozen count',()=>{
  const first={file:spec('directory'),project:'chromium',title:'existing case'};
  const added={...first,title:'new case'};
  const expected=expectedCases([first,added],[first],[]);
  assert.equal(expected.length,2);
  assert(expected.every(c=>c.status==='passed'));
  assert.throws(()=>expectedCases([added],[first],[]),/removed or renamed/);
  assert.throws(()=>expectedCases([first,first],[first],[]),/duplicate/);
});
test('execution rejects absent tests, new skips, failures, retries at normalization and unexpected cases',()=>{
  const row={file:spec('directory'),project:'chromium',title:'new case',status:'passed'};
  const result={...row,expectedStatus:'passed',outcome:'expected',durationMs:10};
  assert(verifySelection([row],[result],'execution').ok);
  for(const actual of [[],[{...result,status:'skipped',expectedStatus:'skipped',outcome:'skipped'}],[{...result,status:'failed',outcome:'unexpected'}],[result,result],[{...result,title:'other case'}]])assert.throws(()=>verifySelection([row],actual,'execution'));
});
test('documented historical skip remains exact; new skip or altered reason fails',()=>{
  const known={file:spec('directory'),project:'webkit',title:'old case',status:'skipped',skipReason:'known reason'};
  const expected=expectedCases([known],[known],[known]);
  const actual={...known,expectedStatus:'skipped',outcome:'skipped',skipReasons:['known reason'],durationMs:0};
  assert(verifySelection(expected,[actual],'execution').ok);
  assert.throws(()=>verifySelection(expected,[{...actual,skipReasons:['other']}],'execution'));
});
test('active Development CI is read only, requires full history and cannot authorize production',()=>{
  const source=read('.github/workflows/development-ci.yml'),w=parse(source);
  assert.deepEqual(w.permissions,{contents:'read'});
  assert.deepEqual(w.on.pull_request.types,['opened','synchronize','reopened','ready_for_review']);
  assert(!Object.hasOwn(w.on,'pull_request_target'));assert(!Object.hasOwn(w.on,'push'));
  assert.equal(w.jobs.development.steps[0].with['fetch-depth'],0);
  assert.equal(w.jobs.development.steps[0].with['persist-credentials'],false);
  assert.doesNotMatch(source,/secrets\.|pages:\s*write|id-token:\s*write|deploy-pages|continue-on-error|git push|repository:\s*thiepn\//);
  assert(source.includes('npm test'));assert(source.includes('npm run typecheck'));assert(source.includes('npm run build'));
  assert(source.includes('node scripts/ci/ci-lite.mjs "$BASE_SHA" "$TESTED_SHA"'));
  for(const name of ['ci-fast','quality-parallel-shadow','hub-public-integration-shadow']){
    assert.deepEqual(Object.keys(parse(read('.github/workflows/'+name+'.yml')).on),['workflow_dispatch'],name);
  }
  const main=parse(read('.github/workflows/quality.yml'));
  assert.equal(main.name,'Quality');assert.deepEqual(main.on.push,{branches:['main']});
  assert(main.jobs.quality.steps.some(s=>s.run==='npm run audit:studio'));
  const deploy=parse(read('.github/workflows/deploy.yml'));
  assert.deepEqual(Object.keys(deploy.on),['workflow_dispatch']);
  assert.equal(deploy.jobs.deploy.needs,'build');
});
test('Library paired checks keep immutable owner and main coverage but do not match Directory',()=>{
  const lib=parse(read('.github/workflows/hub-library-browser.yml'));
  assert.deepEqual(lib.on.push,{branches:['main']});
  assert(lib.on.pull_request.paths.includes('src/lib/workspace/**'));
  assert(lib.on.pull_request.paths.includes('.github/workflows/**'));
  assert(!lib.on.pull_request.paths.includes('src/pages/**'));
  assert(!lib.on.pull_request.paths.includes('src/pages/search/**'));
  assert(lib.jobs['staged-paired'].steps.some(s=>s.with?.repository==='thiepn/library'&&/^[a-f0-9]{40}$/.test(s.with.ref)));
});

test('sensitive files inside an otherwise targeted domain cannot take the shortcut',()=>{
  for(const path of ['src/lib/office/auth.ts','src/lib/office/session-store.ts','src/lib/office/migrations/v2.ts','src/lib/office/token-storage.ts'])assert.equal(select([path],files,policy).mode,'full',path);
});
test('main Quality incorporates the public Node 24 runtime and retains explicit private nonexecution',()=>{
  const main=parse(read('.github/workflows/quality.yml'));
  assert.equal(main.jobs['public-contracts'].steps[1].with['node-version'],'24');
  assert(main.jobs['public-contracts'].steps.some(s=>s.run?.includes('public-contracts-current.mjs')));
  assert.equal(main.jobs['public-contracts'].if,undefined);
  assert.match(main.jobs['public-contracts'].name,/NOT_EXECUTED/);
});

import {files as publicFiles,verifyCurrentPublic} from '../../scripts/ci/public-contracts-current.mjs';
test('current public contract verification permits additions but rejects missing coverage and skips',()=>{
  const manifest=JSON.parse(read('config/ci/public-integration-v1.json'));
  const testResults=publicFiles.map(f=>({name:'/checkout/'+f,status:'passed',assertionResults:Array.from({length:manifest.expectedCounts[f.slice('tests/unit/'.length,-'.test.ts'.length)]+1},(_,i)=>({status:'passed',fullName:'case '+i}))}));
  const total=testResults.reduce((n,f)=>n+f.assertionResults.length,0);
  const report={success:true,numTotalTests:total,numPassedTests:total,numFailedTests:0,numPendingTests:0,numTodoTests:0,testResults};
  assert.equal(verifyCurrentPublic(report,'/checkout').privateStatus,'NOT_EXECUTED');
  assert.equal(verifyCurrentPublic(report,'/checkout').total,136);
  assert.throws(()=>verifyCurrentPublic({...report,testResults:testResults.slice(1)},'/checkout'),/Incomplete/);
  const skipped=structuredClone(report);skipped.testResults[0].assertionResults[0].status='skipped';
  assert.throws(()=>verifyCurrentPublic(skipped,'/checkout'),/Nonpassing/);
  const decreased=structuredClone(report);decreased.testResults[0].assertionResults.splice(0,2);
  assert.throws(()=>verifyCurrentPublic(decreased,'/checkout'),/coverage decreased/);
});
