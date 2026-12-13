import {createRoot} from 'preact/compat/client';
import App from './App.tsx';
import './index.css';

import { loadLocale } from './i18n/load';
import { HUB_STORAGE_KEY } from './utils/store';

function savedLanguage() {
  try {
    const value = JSON.parse(localStorage.getItem(HUB_STORAGE_KEY) ?? 'null')?.preferences?.locale;
    if (value === 'de' || value === 'ko') return value;
  } catch { /* The Hub handles unavailable or corrupt storage. */ }
  return 'en';
}

void loadLocale(savedLanguage()).catch(()=>loadLocale('en')).then(()=>{
  createRoot(document.getElementById('root')!).render(<App />);
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/workspace-sw.js', {scope:'/'}).catch(() => {
    console.warn('Offline startup unavailable');
  });
}
