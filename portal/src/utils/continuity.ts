import { getAppById } from '../data/registry';
import type { HubState } from '../types/hub';

export function workspaceScope(state: HubState) {
  const context = state.preferences.portal?.activeContextId;
  const id = context ? (context.startsWith('ws:') ? context.slice(3) : null) : state.activeWorkspaceId;
  return state.workspaces.find(w => w.id === id && !w.archived)?.id ?? null;
}

type ResumeItem = {
  id: string;
  title: string;
  time: number;
  documentId?: string;
  appId?: string;
  url?: string;
  route?: string;
  isReadLater?: boolean;
};

export function recentWork(state: HubState): ResumeItem[] {
  if (!state.preferences.recordHistory) return [];
  const scope = workspaceScope(state);
  const visible = (id?: string) => scope ? scope === id :
    !id || state.workspaces.some(w => w.id === id && !w.archived);
  const items: ResumeItem[] = [];
  for (const doc of state.localDocuments) {
    if (doc.ownerScope === 'local-guest' && visible(doc.workspaceId)) items.push({
      id:'doc-'+doc.id, documentId:doc.id, title:doc.title, time:Date.parse(doc.updatedAt),
    });
  }
  for (const event of state.activityHistory) {
    if (!visible(event.workspaceId)) continue;
    const time = Date.parse(event.timestamp);
    const url = event.targetUrl;
    if (event.kind === 'app_launch' && event.appId) {
      const app = getAppById(event.appId);
      if (app) items.push({id:'app-'+app.id, appId:app.id, title:app.name,
        url:url?.startsWith(app.url) ? url : app.url, time});
    } else if (event.kind === 'workspace_visit' && event.workspaceId && !scope) {
      items.push({id:'ws-'+event.workspaceId, title:event.title, route:'/workspaces/'+event.workspaceId, time});
    } else if (event.targetRoute === '/focus' || event.targetRoute === '/flows') {
      items.push({id:event.id,title:event.title,route:event.targetRoute,time});
    } else if (url && /^https?:\/\//i.test(url)) {
      items.push({id:event.id,title:event.title,url,time});
    }
  }
  const seen = new Set<string>();
  return items.sort((a,b) => b.time-a.time).filter(item => {
    const key = item.appId ? item.id : item.url ?? item.route ?? item.id;
    if (!Number.isFinite(item.time) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Keep manual order stable. Suggestions never write to the pin list.
export function suggestedApps(state: HubState, pinned: string[], mode?:string) {
  if (mode==='off'||state.preferences.portal?.suggestApps === false) return [];
  const candidates = mode==='recent'||mode==='frequent'?[]:[...state.favoriteAppIds];
  if (state.preferences.recordHistory && mode!=='favorites') {
    const launches=state.activityHistory.filter(event=>event.kind==='app_launch' && event.appId && !event.workspaceId);
    if(mode==='frequent') launches.sort((a,b)=>(b.visits??1)-(a.visits??1));
    for (const event of launches) {
      candidates.push(event.appId!);
    }
  }
  return [...new Set(candidates)].filter(id => !pinned.includes(id) && getAppById(id)).slice(0,3);
}

export function suggestionLabel(locale: 'en' | 'de' | 'ko') {
  return {en:'Suggested apps',de:'Vorgeschlagene Apps',ko:'추천 앱'}[locale];
}
