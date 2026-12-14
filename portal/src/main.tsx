import './index.css';

if (location.pathname === '/' && location.hash === '#reading') {
  location.replace('/home/#reading');
} else if (location.pathname === '/' && /^\?(desk|mode=(today|focus))$/.test(location.search)) {
  delete window.__hubStart;
  void import('./desk').then(m=>m.openDesk()).catch(()=>{
    document.body.innerHTML='<p>Workspace unavailable. <a href="/">Return to THIEPN</a></p>';
  });
} else {
  void import('./launcher');
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/workspace-sw.js', {scope:'/'}).catch(() => {
    console.warn('Offline startup unavailable');
  });
}
