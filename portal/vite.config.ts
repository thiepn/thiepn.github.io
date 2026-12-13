import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Astro owns the manifest, root service worker and published routes.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    assetsDir: 'portal-assets',
    rolldownOptions: {output: {codeSplitting: {groups: [
      {name:'react',test:/node_modules\/(react|react-dom|scheduler)\//},
      {name:'translations',test:/src\/i18n\//},
    ]}}},
  },
});
