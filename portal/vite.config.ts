import { version } from './package.json';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { HUB_VISIBLE_APP_IDS } from '../src/lib/workspace/visible-apps.ts';

// Astro owns the manifest, root service worker and published routes.
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'portal-launch-destinations',
    enforce: 'pre',
    // Start the selected language alongside the entry instead of waiting for JS evaluation.
    transformIndexHtml: {
      order:'post',
      handler(html,ctx) {
        if (!ctx.bundle) return html;
        const packs = Object.values(ctx.bundle).filter(chunk=>chunk.type==='chunk' && /^(en|de|ko|launcher|desk)$/.test(chunk.name));
        const paths = Object.fromEntries(packs.map(chunk=>[chunk.name,'/'+chunk.fileName]));
        const entry = Object.values(ctx.bundle).find(chunk=>chunk.type==='chunk' && chunk.isEntry);
        if (!entry) throw Error('Missing portal entry');
        return html.replace('<link rel="manifest"', `<meta name="application-version" content="${version}"><link rel="modulepreload" href="/${entry.fileName}"><script>
          {const paths=${JSON.stringify(paths)};
          const preload=href=>{const link=document.createElement('link');link.rel='modulepreload';link.href=href;document.head.append(link)};
          if(location.pathname==='/'&&/^\\?(desk|mode=(today|focus))$/.test(location.search)){
            preload(paths.desk);
            document.documentElement.dataset.desk='true';
          }else{
          preload(paths.launcher);
          let lang='en';
          try {
            const raw=localStorage.getItem('thiepn_hub_v1_state');
            window.__hubStart={raw};
            const saved=window.__hubStart.saved=JSON.parse(raw);
            const prefs=saved?.preferences;
            if(prefs?.locale==='ko'||prefs?.locale==='de')lang=prefs.locale;
            document.documentElement.lang=lang;
            if(prefs?.theme==='dark'||(prefs?.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');
          }catch{}
          preload(paths[lang]);}}
        </script><link rel="manifest"`);
      }
    },
    load(id) {
      if (!id.endsWith('/src/generated/launch-manifest.json')) return;
      const manifest = JSON.parse(readFileSync(id, 'utf8'));
      const entries = HUB_VISIBLE_APP_IDS.map(key => {
        const app = manifest.entries.find((item:{id:string}) => item.id === key);
        if (!app || app.visibility !== 'public' || app.state !== 'active') throw Error('Unavailable app: '+key);
        const {id,url,visibility,state} = app;
        return {id,url,visibility,state};
      });
      return JSON.stringify({entries});
    },
  }],
  resolve: {
    alias: [
      {find: 'react-dom/client', replacement: 'preact/compat/client'},
      {find: 'react-dom', replacement: 'preact/compat'},
      {find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime'},
      {find: 'react/jsx-dev-runtime', replacement: 'preact/jsx-dev-runtime'},
      {find: 'react', replacement: 'preact/compat'},
    ],
  },
  build: { modulePreload: false, assetsDir: 'portal-assets' },
});
