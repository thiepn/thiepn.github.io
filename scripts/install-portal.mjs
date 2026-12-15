import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { HUB_VISIBLE_APP_IDS } from '../src/lib/workspace/visible-apps.ts';

// Keep existing Astro routes authoritative. Only add previously unused paths.
await cp('portal/dist/hub-fonts', 'dist/hub-fonts', {recursive:true});
await cp('portal/dist/portal-assets', 'dist/portal-assets', {recursive:true});
await cp('portal/dist/opensearch.xml','dist/opensearch.xml');
const shell = await readFile('dist/index.html','utf8');
const routes = ['gateway','atlas','habits','schedule','boards','sites','bookmarks','suite','today','workbench',
  'focus','review','weekly','workspaces','workspace','planner','capture','documents','docs',
  'account','connections','settings','portal/apps','portal/directory','portal/inbox','portal/flows','portal/about'];
for (const id of [...HUB_VISIBLE_APP_IDS, 'library','tbc']) {
  routes.push('apps/'+id, 'suite/'+id, 'directory/'+id);
}
for (const route of routes) {
  await mkdir('dist/'+route,{recursive:true});
  await writeFile('dist/'+route+'/index.html',shell,{flag:'wx'});
}
