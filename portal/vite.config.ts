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
        const packs = Object.values(ctx.bundle).filter(chunk=>chunk.type==='chunk' && /^(en|de|ko)$/.test(chunk.name));
        const paths = Object.fromEntries(packs.map(chunk=>[chunk.name,'/'+chunk.fileName]));
        return html.replace('<head>', `<head><script>
          {const paths=${JSON.stringify(paths)};
          let lang='en';
          try {const saved=JSON.parse(localStorage.getItem('thiepn_hub_v1_state'))?.preferences?.locale;
            if(saved==='ko'||saved==='de')lang=saved;}catch{}
          const link=document.createElement('link');
          link.rel='modulepreload';link.href=paths[lang];document.head.append(link);}
        </script>`);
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
  build: { assetsDir: 'portal-assets' },
});
