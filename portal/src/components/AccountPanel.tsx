import { ArrowRight, ArrowUpRight, Monitor, RefreshCw } from 'lucide-react';
import { Cue } from './Cue';
import { useLayoutEffect, useRef } from 'react';
import { managedAccountEnabled, setupHubAccount } from '../../../src/scripts/hub-account';
import { useHub } from '../context/HubContext';

// The canonical client binds its controls and cross-tab listeners once per document.
// Keep those same controls across SPA tab changes, including while a check is pending.
const controls = [
  ['login', 'Sign in', 'Anmelden', '로그인'],
  ['switch', 'Switch account', 'Konto wechseln', '계정 변경'],
  ['logout', 'Sign out of Hub', 'Vom Hub abmelden', '허브에서 로그아웃'],
  ['retry', 'Try again', 'Erneut versuchen', '다시 시도'],
] as const;

function createPanel() {
  const panel = document.createElement('section');
  panel.dataset.hubAccount = '';
  panel.className = 'space-y-3';
  const status = document.createElement('p');
  status.dataset.authStatus = '';
  status.setAttribute('role','status');
  status.className = 'text-sm font-semibold break-words';
  status.textContent = 'Connecting…';
  const actions = document.createElement('div');
  actions.className = 'flex flex-wrap gap-2';
  for (const [action] of controls) {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.setAttribute('data-auth-'+action, '');
    button.className = 'cursor-pointer rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white disabled:opacity-60';
    actions.append(button);
  }
  panel.append(status, actions);
  if (managedAccountEnabled) {
    void setupHubAccount(panel, identity => {
      panel.dataset.identity = identity.status;
    });
  } else {
    status.textContent = 'THIEPN Account unavailable';
  }
  return panel;
}
let sessionPanel: HTMLElement | undefined;

export default function AccountPanel() {
  const { locale, dict } = useHub();
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = sessionPanel ??= createPanel();
    for (const [action,en,de,ko] of controls) {
      panel.querySelector('button[data-auth-'+action+']')!.textContent = {en,de,ko}[locale];
    }
    host.current!.append(panel);
    return () => panel.remove();
  }, [locale]);
  return (
    <div className="space-y-3">
      <div ref={host} />
      <div className="account-destinations">
        <a href="/?desk">
          <Cue name="workspace" tile />
          <span>{{en:'Account workspace',de:'Konto-Arbeitsbereich',ko:'계정 작업 공간'}[locale]}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
        <a href="/home/settings/">
          <span className="cue cue-tile" data-tone="violet" aria-hidden="true"><RefreshCw /></span>
          <span>{{en:'Sync & backups',de:'Sync & Backups',ko:'동기화 및 백업'}[locale]}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
        <a href="https://account.thiepn.dev/" rel="noreferrer">
          <Cue name="account" tile />
          <span>{dict.gateway.accountPortalLink}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="flex items-start gap-2 text-sm text-[var(--hub-muted)]">
        <Monitor className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
        {dict.system.accountLocalSessionBody}
      </p>
    </div>
  );
}
