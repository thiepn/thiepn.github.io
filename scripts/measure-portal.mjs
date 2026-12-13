import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';
import budgets from '../performance-budgets.json' with {type:'json'};

const root = resolve(process.argv[2] ?? 'dist');
const cache = new Map();
const server = createServer(async (req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname;
  const file = resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+sep)) return res.writeHead(403).end();
  try {
    if (!cache.has(file)) cache.set(file,gzipSync(await readFile(file),{level:9}));
    const mime = {js:'text/javascript',css:'text/css',html:'text/html',jpg:'image/jpeg',svg:'image/svg+xml'};
    res.writeHead(200,{'Content-Encoding':'gzip','Content-Type':mime[file.split('.').pop()]??'application/octet-stream'});
    res.end(cache.get(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin = 'http://127.0.0.1:'+server.address().port;
const markup=await readFile(resolve(root,'index.html'),'utf8');
const inline=[...markup.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
  .filter(match=>match[1].trim()).reduce((sum,m)=>sum+gzipSync(m[1],{level:9}).length,0);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  for (const width of [1280,390]) {
    const samples=[];
    for (let run=0;run<6;run++){
      const ctx=await browser.newContext({viewport:{width,height:820},serviceWorkers:'block'});
      await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const page=await ctx.newPage();
      const scripts=new Set();
      page.on('response',r=>{if(r.request().resourceType()==='script'||r.url().endsWith('.js'))scripts.add(r.url())});
      await page.addInitScript(()=>{
        const observer=new MutationObserver(()=>{
          if(document.querySelector('#hub-main input') && document.querySelector('#hub-main button')){
            performance.mark('launcher'); observer.disconnect();
          }
        });
        observer.observe(document,{subtree:true,childList:true});
      });
      await page.goto(origin);
      await page.waitForFunction(()=>performance.getEntriesByName('launcher').length>0,null,{timeout:5000});
      await page.waitForTimeout(800);
      const timing=await page.evaluate(()=>['first-contentful-paint','launcher'].map(n=>Math.round(performance.getEntriesByName(n)[0].startTime)));
      const bytes=inline+[...scripts].reduce((sum,url)=>sum+cache.get(resolve(root,'.'+new URL(url).pathname)).length,0);
      if(run===1)console.log(width, [...scripts].map(s=>s.split('/').pop()));
      if(run) samples.push([...timing,bytes]);
      await ctx.close();
    }
    const median=i=>samples.map(s=>s[i]).sort((a,b)=>a-b)[2];
    console.log({width,fcpMs:median(0),launcherDomMs:median(1),gzipKiB:median(2)/1024,samples});
    if(!process.argv.includes('--baseline'))assert(samples.every(s=>s[2]<=budgets.initialJavascriptGzipBytes));
  }
} finally {await browser.close();server.close();}
