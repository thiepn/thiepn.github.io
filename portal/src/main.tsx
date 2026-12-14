import {createRoot} from 'preact/compat/client';
import App from './App.tsx';
import './index.css';

import { loadLocale } from './i18n/load';
import { readStartup } from './startup';

const snapshot = readStartup();
const language = snapshot.saved?.preferences?.locale;
void loadLocale(language === 'de' || language === 'ko' ? language : 'en').catch(()=>loadLocale('en')).then(()=>{
  const search = document.querySelector<HTMLInputElement>('#early-search');
  const query = search && (search.value || search === document.activeElement) ? search.value : null;
  createRoot(document.getElementById('root')!).render(<App snapshot={snapshot} query={query} />);
  document.getElementById('early-hub')?.remove();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/workspace-sw.js', {scope:'/'}).catch(() => {
    console.warn('Offline startup unavailable');
  });
}
