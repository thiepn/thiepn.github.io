// The workspace owns its own scoped stores, identity lifecycle and keyboard handlers.
// Mount it instead of starting a second application alongside the launcher.
export async function openDesk() {
  const response = await fetch('/home/', {headers:{'X-Hub-Navigation':'1'}, redirect:'error'});
  if (!response.ok) throw Error('Workspace unavailable');
  const shell = new DOMParser().parseFromString(await response.text(), 'text/html');
  const main = shell.querySelector('main#main-content');
  if (!main?.querySelector('[data-workspace][data-view="home"]')) throw Error('Invalid workspace');
  // Library consent is tied to the exact host pathname by the Library owner.
  const reading = document.createElement('a');
  reading.href = '/home/#reading';
  reading.className = 'ws-button';
  reading.textContent = 'Open reading connection';
  const host = main.querySelector('[data-reading-shell]');
  const continuation = host?.querySelector('[data-owner-continue]');
  host?.replaceWith(reading);
  if (continuation) reading.after(continuation);
  const assets = (selector: string, attr: string) => {
    const paths = Array.from(shell.querySelectorAll(selector), el => el.getAttribute(attr)!);
    if (!paths.length || paths.some(path => !/^\/_astro\/[\w.-]+\.(?:css|js)$/.test(path))) {
      throw Error('Unexpected workspace asset');
    }
    return paths;
  };
  const modules = assets('script[type=module][src]', 'src');
  await Promise.all(assets('link[rel=stylesheet]', 'href').map(href => new Promise<void>((resolve,reject)=>{
    const link = document.createElement('link');
    link.rel='stylesheet';
    link.href=href;
    link.onload=()=>resolve();
    link.onerror=reject;
    document.head.append(link);
  })));
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')) {
    if (!link.getAttribute('href')?.startsWith('/_astro/')) link.remove();
  }
  const html = document.documentElement;
  html.lang='en';
  html.className='js';
  html.dataset.workspacePage='true';
  let preference = 'system';
  try { preference = localStorage.getItem('thiepn:index-theme') || preference; } catch { /* Optional. */ }
  html.dataset.themePreference = preference;
  html.dataset.theme = preference === 'dark' || (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  html.style.colorScheme = html.dataset.theme;
  document.title = shell.title;
  document.body.className='';
  document.body.replaceChildren(shell.querySelector('.skip-link')!,main);
  for (const path of modules) await import(/* @vite-ignore */ path);
}
