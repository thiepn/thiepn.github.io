import {test, expect} from 'vitest';
import {startupGraph} from '../../scripts/startup-graph.mjs';
import {gzipSync} from 'node:zlib';

test('startup counts preloads, static transitive imports, inline code and active language exactly once',()=>{
  const scripts={
    'start.js':"import './shared.js'; import('./settings.js')",
    'shared.js':"export * from './leaf.js'",
    'leaf.js':"import './shared.js';",
    'preloaded.js':"import './leaf.js';",
    'ko.js':"export const title = '검색'",
  };
  const page=`<script type="module" src="/start.js"></script>
    <link href='/preloaded.js' rel='modulepreload'><link rel="modulepreload" href="/shared.js">
    <script>boot()</script><script type="application/json">{"key":1}</script>`;
  const graph=startupGraph(page,'index.html',file=>scripts[file],['/ko.js']);
  expect(graph.files.size).toBe(5);
  expect(graph.bytes).toBe([...Object.values(scripts),'boot()'].reduce((sum,code)=>sum+gzipSync(code,{level:9}).length,0));
});
test('unmeasured external JavaScript fails closed',()=>{
  expect(()=>startupGraph('<script src="https://example.org/a.js"></script>','index.html',()=>null)).toThrow('external script');
});
