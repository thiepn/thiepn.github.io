// CI Lite: select current tests conservatively; no PR result authorizes deployment.
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,symlinkSync,rmSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {normalizeReport,compareCases,validateBaseline} from './baseline.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const need=(ok,message)=>{if(!ok)throw Error(message);};
const key=c=>JSON.stringify([c.project,c.file,c.title]);
const stable=xs=>[...new Set(xs)].sort();
const spec=n=>'tests/studio/'+n+'.spec.ts';
const engines=['chromium','firefox','webkit'];
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const sha=/^[a-f0-9]{40}$/;
const historical=()=>validateBaseline(json(join(root,'config/ci/baseline-v1.json'))).quality.stages.at(-1).cases;
const loadPolicy=()=>json(join(root,'config/ci/test-impact-v1.json'));
export function select(paths,files,policy=loadPolicy()){
  need(Array.isArray(paths)&&paths.every(p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.split('/').includes('..')),'Invalid changed path list');
  const existing=new Set(files), selected=new Set(), domains=new Set(), reasons=[];
  let full=paths.length===0;
  const requireSpec=n=>{const f=spec(n);need(existing.has(f),'Required test suite missing: '+f);selected.add(f);};
  const domain=n=>{
    if(domains.has(n))return;
    domains.add(n);
    const d=policy.domains[n];need(d,'Unknown dependent domain: '+n);
    d.specs.forEach(requireSpec);d.dependsOn.forEach(domain);
  };
  // Only narrowly reviewed paths receive targeted scope; everything else expands.
  for(const p of paths){
    if(/^(?:supabase\/|vendor\/|\.github\/|scripts\/ci\/)|(?:^|[\/._-])(?:auth|authorization|credential|credentials|token|tokens|security|migration|migrations|permissions|encryption|crypto|session|sync)(?:[\/._-]|$)/i.test(p)){
      full=true;reasons.push([p,'security or platform-sensitive: full regression']);continue;
    }
    if(p==='src/lib/directory.ts'||p.startsWith('src/pages/directory/')||p==='tests/unit/directory.test.ts'||p===spec('directory')){
      requireSpec('directory');reasons.push([p,'directory']);continue;
    }
    if(p==='src/pages/search/index.astro'){
      requireSpec('search-inbox');requireSpec('hub-approved-source-search');
      if(existing.has(spec('directory')))requireSpec('directory');
      reasons.push([p,'search entry']);continue;
    }
    if(existing.has(p)&&p.startsWith('tests/studio/')&&p.endsWith('.spec.ts')){
      selected.add(p);reasons.push([p,'changed browser spec']);continue;
    }
    if(/^(?:docs\/[^]+\.md|README\.md|AGENTS\.md|CONTRIBUTING\.md)$/.test(p)){
      reasons.push([p,'documentation']);continue;
    }
    const matches=Object.entries(policy.domains).filter(([,d])=>d.paths.includes(p)||(d.prefixes??[]).some(prefix=>p.startsWith(prefix)));
    if(matches.length){
      matches.forEach(([n])=>domain(n));reasons.push([p,matches.map(([n])=>n).join(',')]);continue;
    }
    // A unit test can affect fixtures, config, or cross-domain contracts; default broad.
    full=true;reasons.push([p,'unknown/shared/security-sensitive: full regression']);
  }
  if(full)return {mode:'full',files:stable(files),domains:[...domains],reasons};
  if(!selected.size){requireSpec('hub-continuity');requireSpec('hub-release');}
  // Shell changes require the complete suite. Office changes include Account-dependent tests.
  if(domains.has('shell'))return {mode:'full',files:stable(files),domains:[...domains],reasons};
  return {mode:'targeted',files:stable(selected),domains:[...domains],reasons};
}
export function expectedCases(current,previous,approvedSkips){
  const ids=new Set(current.map(key));
  need(ids.size===current.length&&current.length>0,'Empty or duplicate current discovery');
  const removed=previous.filter(c=>!ids.has(key(c)));
  need(!removed.length,'Previously discovered tests removed or renamed; review coverage explicitly: '+removed.map(key).join(', '));
  const skips=new Map(approvedSkips.filter(c=>c.status==='skipped').map(c=>[key(c),c]));
  return current.map(c=>skips.has(key(c))?{...c,status:'skipped',skipReason:skips.get(key(c)).skipReason}:{...c,status:'passed'});
}
export function verifySelection(expected,actual,mode){
  const parity=compareCases(expected,actual,mode);
  need(parity.ok,mode+' parity failed: '+JSON.stringify(parity));
  return parity;
}
function listFiles(ref){
  return git('ls-tree','-r','--name-only','-z',ref,'tests/studio').split('\0').filter(p=>p.endsWith('.spec.ts'));
}
function playwright(cwd,args,out){
  const result=spawnSync(process.execPath,[join(root,'node_modules/@playwright/test/cli.js'),'test','-c','playwright.studio.config.ts',...args,'--reporter=json'],{cwd,encoding:'utf8',maxBuffer:64*1024*1024,env:process.env});
  writeFileSync(out,result.stdout??'');
  if(result.stderr)process.stderr.write(result.stderr);
  if(result.error)throw result.error;
  if(result.status!==0){
    // Reporter output is otherwise hidden in JSON: print actual named failing assertions.
    try{
      const report=json(out);
      const walk=s=>{for(const t of s.specs??[])for(const x of t.tests??[])for(const r of x.results??[])if(!['passed','skipped'].includes(r.status))console.error(x.projectName+' '+t.file+' › '+t.title+'\n'+(r.error?.message??r.errors?.map(e=>e.message).join('\n')??r.status));
        for(const child of s.suites??[])walk(child);};
      for(const s of report.suites??[])walk(s);
      for(const e of report.errors??[])console.error(e.message);
    }catch{console.error('No valid browser report; inspect artifact: '+out);}
    throw Error('Playwright exited '+result.status);
  }
  return json(out);
}
function discover(cwd,files,out,args=[]){
  need(files.length>0,'No tracked studio specifications');
  const rows=normalizeReport([playwright(cwd,['--list',...args],out)],files.map(file=>({file})),'discovery');
  for(const f of files)for(const e of engines)need(rows.some(c=>c.file===f&&c.project===e),'Missing discovery: '+e+' '+f);
  need(new Set(rows.map(key)).size===rows.length,'Duplicate discovery');
  return rows;
}
function main(){
  const [base,head,out]=process.argv.slice(2);
  need(sha.test(base??'')&&sha.test(head??'')&&out,'Usage: ci-lite.mjs BASE_SHA TESTED_SHA OUTPUT_DIRECTORY');
  need(git('rev-parse','HEAD').trim()===head,'Tested SHA differs from checkout');
  git('merge-base','--is-ancestor',base,head);
  mkdirSync(out,{recursive:true});
  const files=listFiles(head);
  const current=discover(root,files,join(out,'current-discovery.json'));
  let previous=current;
  if(base!==head){
    const tmp=mkdtempSync(join(tmpdir(),'ci-lite-base-')),worktree=join(tmp,'source');
    try{
      git('worktree','add','--detach',worktree,base);
      symlinkSync(join(root,'node_modules'),join(worktree,'node_modules'),'dir');
      previous=discover(worktree,listFiles(base),join(out,'base-discovery.json'));
    }finally{
      try{git('worktree','remove','--force',worktree);}finally{rmSync(tmp,{recursive:true,force:true});}
    }
  }
  const expected=expectedCases(current,previous,historical());
  const paths=git('diff','--name-only','--no-renames','-z',base,head).split('\0').filter(Boolean);
  const plan=select(paths,files);
  const picked=expected.filter(c=>plan.files.includes(c.file));
  need(picked.length>0,'No selected tests');
  writeFileSync(join(out,'plan.json'),JSON.stringify({base,head,...plan,expectedCases:picked.length,releaseEvidence:false},null,2)+'\n');
  console.log('CI Lite '+plan.mode+': '+picked.length+' of '+current.length+' current browser cases; '+plan.files.length+' spec files');
  for(const [path,reason] of plan.reasons)console.log(path+': '+reason);
  const args=plan.mode==='full'?[]:plan.files;
  const selected=discover(root,plan.files,join(out,'selected-discovery.json'),args);
  verifySelection(picked,selected,'discovery');
  // Execute precisely the selected suite, once, in all configured browsers.
  const actual=normalizeReport([playwright(root,args,join(out,'execution.json'))],picked,'execution');
  const parity=verifySelection(picked,actual,'execution');
  writeFileSync(join(out,'parity.json'),JSON.stringify(parity,null,2)+'\n');
  const summary='## Development CI — '+plan.mode+'\n\n'+actual.filter(c=>c.status==='passed').length+' passed, '+actual.filter(c=>c.status==='skipped').length+' documented skips; '+picked.length+' selected of '+current.length+' discovered cases.\n\nPrivate integrations NOT_EXECUTED; not production authorization.\n';
  console.log(summary);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{main();}catch(e){console.error('CI Lite: '+e.message);process.exitCode=1;}
}
