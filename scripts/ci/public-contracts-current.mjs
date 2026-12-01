// Current public contracts only. Actual owner/private integration remains NOT_EXECUTED.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../../',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'config/ci/public-integration-v1.json'),'utf8'));
export const files=[...new Set(manifest.contracts.flatMap(c=>c.files))].sort().map(f=>'tests/unit/'+f+'.test.ts');
const need=(v,m)=>{if(!v)throw Error(m);};
export function verifyCurrentPublic(report,checkoutRoot=root){
  need(report?.success===true&&Array.isArray(report.testResults),'Unsuccessful or missing public contract report');
  for(const field of ['numFailedTests','numPendingTests','numTodoTests'])need(report[field]===0,'Nonpassing public contract: '+field);
  const seen=new Set(),counts={};
  for(const s of report.testResults){
    const path=s.name.replaceAll('\\','/');
    const prefix=checkoutRoot.replaceAll('\\','/').replace(/\/$/,'')+'/';
    const f=path.startsWith(prefix)?path.slice(prefix.length):path.replace(/^\.\//,'');
    need(files.includes(f)&&!seen.has(f),'Unexpected or duplicate public suite: '+f);
    seen.add(f);need(s.status==='passed'&&Array.isArray(s.assertionResults)&&s.assertionResults.length>0,'Missing or failed public suite: '+f);
    const minimum=manifest.expectedCounts[f.slice('tests/unit/'.length,-'.test.ts'.length)];
    need(s.assertionResults.length>=minimum,'Historical public contract coverage decreased: '+f);
    for(const t of s.assertionResults)need(t.status==='passed'&&typeof t.fullName==='string'&&t.fullName.length>0,'Nonpassing public assertion: '+f+' '+t.fullName);
    counts[f]=s.assertionResults.length;
  }
  need(seen.size===files.length,'Incomplete public contract suites');
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  need(report.numTotalTests===total&&report.numPassedTests===total,'Public assertion totals mismatch');
  return {publicStatus:'PASSED',privateStatus:'NOT_EXECUTED',counts,total,releaseEvidence:false};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    need(process.versions.node.split('.')[0]==='24','Public contract runtime must be Node 24');
    const out=process.argv[2];need(out,'Output directory required');mkdirSync(out,{recursive:true});
    const report=resolve(out,'vitest.json');
    const result=spawnSync('npx',['--no-install','vitest','run',...files,'--reporter=json','--outputFile='+report],{cwd:root,stdio:'inherit'});
    if(result.error)throw result.error;need(result.status===0,'Public contract execution failed');
    const summary=verifyCurrentPublic(JSON.parse(readFileSync(report,'utf8')));
    writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
    console.log(summary);
  }catch(e){console.error(e.message);process.exitCode=1;}
}
