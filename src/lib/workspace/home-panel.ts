import {noteTitle,type HubNote} from '../notes/model';
import { isHubVisibleApp } from './visible-apps';
import { integratedLocalDay } from './integrated-overview';
import { renderFolioDevice, type FolioDeviceStatus } from './folio-panel';
import { renderNotesDevice, type NotesDeviceStatus } from './notes-panel';
import type { NotesDeviceSummary } from './notes-device';
import type { FolioDeviceSnapshot } from './folio-device';
import { dayKey } from './model';
import { HUB_LANGUAGE_IDS, HUB_LANGUAGE_OWNER_ROUTES, ownerLanguageLink, type HubLanguageCard } from './language-read';
import type { WorkspaceState, AppShortcut } from './types';

export type LanguageLoadStatus = 'signed-out' | 'loading' | 'ready' | 'unavailable';
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
const labelTime = (value: string, zone: string) => new Date(value).toLocaleTimeString(undefined, {
  timeZone: zone, hour: '2-digit', minute: '2-digit',
});
const viewDate = (date: string) => new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' });

export function renderIntegratedHome(
  state: WorkspaceState, status: LanguageLoadStatus, cards: readonly HubLanguageCard[],
  checkedAt: number | null, apps: readonly AppShortcut[],
  folio: { status: FolioDeviceStatus; snapshot: FolioDeviceSnapshot | null } =
      { status: 'disconnected', snapshot: null },
  notesSource: { status: NotesDeviceStatus; snapshot: NotesDeviceSummary | null } =
      { status: 'disconnected', snapshot: null },
  nativeNotes:readonly HubNote[] = [],
): string {
  const day = integratedLocalDay(state);
  const zone = state.preferences.timezone;

  const tasks = day.tasks.slice(0, 4).map(task =>
    '<div class="ws-brief-item"><button type="button" data-action="edit-task" data-id="' + esc(task.id) + '">' + esc(task.title) +
    '</button><small>' + (task.due < day.date ? 'Overdue' : task.time ? esc(task.time) : '') + '</small>' +
    (task.completedAt ? '<small>Done</small>' : '<button type="button" class="ws-brief-done" data-action="brief-complete-task" data-id="' + esc(task.id) + '" aria-label="Complete ' + esc(task.title) + '">Done</button>') + '</div>'
  ).join('');
  const agenda = day.agenda.slice(0, 4).map(event =>
    '<div class="ws-brief-item"><span class="ws-brief-time">' +
    (event.allDay ? 'All day' : esc(labelTime(event.start, zone))) +
    '</span><button type="button" data-action="edit-event" data-id="' + esc(event.id) +
    '">' + esc(event.title) + '</button></div>'
  ).join('');
  const upcoming = day.upcoming.slice(0, 3).map(event => {
    const when = event.allDay ? event.date : dayKey(zone, new Date(event.start));
    return '<div class="ws-brief-item"><small class="ws-brief-time">' + esc(when.slice(5)) +
      '</small><button type="button" data-action="edit-event" data-id="' + esc(event.id) + '">' +
      esc(event.title) + '</button></div>';
  }).join('');
  const trackers = day.trackerProgress.slice(0, 4).map(tracker => {
    const progress = Math.min(tracker.total, tracker.goal);
    return '<div class="ws-brief-tracker"><div><strong>' + esc(tracker.title) + '</strong>' +
      '<small>' + esc(tracker.total) + ' / ' + esc(tracker.goal) + ' ' +
      esc(tracker.unit) + ' · ' + esc(tracker.cadence === 'daily' ? 'today' : 'this week') + '</small></div>' +
      '<progress value="' + progress + '" max="' + tracker.goal + '" aria-label="' + esc(tracker.title) +
      ' progress"></progress><button type="button" class="ws-text-button" data-action="brief-log-tracker" data-id="' +
      esc(tracker.id) + '">Log</button></div>';
  }).join('');
  const native= nativeNotes.filter(n=>n.trashedAt===null&&n.archivedAt===null);
  const notes = [
    ...native.map(n=>({id:n.id,title:noteTitle(n),updatedAt:new Date(n.updatedAt).toISOString(),native:true})),
    ...state.notes.filter(n=>!native.some(m=>m.id===n.id&&m.title===n.title&&m.content===n.body)).map(n=>({...n,native:false})),
  ].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,4).map(note =>
    '<div class="ws-brief-item"><span aria-hidden="true">·</span>' +
    (note.native?'<a href="/home/notes/#note='+esc(note.id)+'">'+esc(note.title)+'</a>':
      '<button type="button" data-action="edit-note" data-id="' + esc(note.id) + '">' + esc(note.title || 'Untitled note') + '</button>')+'<small>' +
    esc(new Date(note.updatedAt).toLocaleDateString()) + '</small></div>'
  ).join('');
  const languageMessage = status === 'signed-out' ? 'Sign in to Hub to check published language summaries.'
    : status === 'loading' ? 'Checking your published language progress…'
    : status === 'unavailable' ? (cards.length ? 'Source is unreachable. Last result from this tab is shown below.' : 'Language source unavailable. No progress is assumed.')
    : !cards.length ? 'No visible language snapshots have been published to Core for this account.' : '';
  const visibleLanguages = HUB_LANGUAGE_IDS.filter(isHubVisibleApp);
  const languageRows = status === 'signed-out' ? '' : visibleLanguages.map(id => {
    const card = cards.find(value => value.appId === id);
    const app = apps.find(value => value.id === id);
    const title = id[0]!.toUpperCase() + id.slice(1);
    const sourceUrl = app?.url ?? HUB_LANGUAGE_OWNER_ROUTES[id];
    const link = sourceUrl ? ownerLanguageLink(sourceUrl, card?.action.route) : null;
    if (!card) return '<div class="ws-language-row"><div><strong>' + title +
      '</strong><small>' + (status === 'unavailable' ? 'Source unavailable' : status === 'loading' ? 'Checking published snapshot' : 'Not shared or no publisher snapshot') + '</small></div>' +
      (sourceUrl ? '<a href="' + esc(sourceUrl) + '" rel="noreferrer">Study in app ↗</a>' : '') + '</div>';
    const snapshot = viewDate(card.generatedAt);
    const freshness = status === 'unavailable' || card.stale ? 'Outdated source snapshot' : 'Source snapshot';
    const metrics = card.metrics.map(metric => esc(metric.label) + ': ' + esc(metric.current) +
      (metric.total === undefined ? '' : ' / ' + esc(metric.total)) +
      (metric.unit ? ' ' + esc(metric.unit) : '')).join(' · ');
    return '<div class="ws-language-row"><div><strong>' + esc(card.name) + '</strong>' +
      '<span class="ws-language-numbers">' + card.due + ' due · ' + card.todayEvents +
      ' study events today · ' + card.streakDays + '-day streak</span>' +
      (metrics ? '<small>' + metrics + '</small>' : '') +
      '<small>' + freshness + ' · generated ' + esc(snapshot) + '</small></div>' +
      (link ? '<a href="' + esc(link) + '" rel="noreferrer">' + esc(card.action.label || 'Continue in app') + ' ↗</a>' : '') + '</div>';
  }).join('');
  return '<section class="ws-daily-brief" aria-label="Daily information without opening other apps">' +
    '<header class="ws-brief-heading"><div><h2>Today at a glance</h2></div>' +
    (!visibleLanguages.length || status === 'signed-out' ? '' :
      '<button type="button" class="ws-text-button" data-action="refresh-languages">Refresh languages</button>') +
    '</header><div class="ws-brief-grid">' +
    '<section class="ws-brief-card"><header><h3>Tasks</h3>' + '</header>' +
    '<p class="ws-brief-stat">' + day.remaining + ' remaining' +
    (day.overdue ? ' · ' + day.overdue + ' overdue' : '') + '</p>' +
    (tasks || '<p class="ws-muted">No tasks due or overdue in this workspace.</p>') +
    (day.unscheduled ? '<small class="ws-muted">' + day.unscheduled + ' unscheduled tasks</small>' : '') +
    '<div class="ws-brief-actions"><button type="button" class="ws-text-button" data-action="brief-new-task">Add task</button><a href="/home/tasks/">All tasks</a></div></section>' +
    '<section class="ws-brief-card"><header><h3>Agenda</h3>' + '</header>' +
    (agenda || '<p class="ws-muted">No events today.</p>') +
    (upcoming ? '<details class="ws-brief-upcoming"><summary>Next 7 days · ' + day.upcoming.length +
      ' upcoming</summary>' + upcoming + '</details>' : '') +
    '<div class="ws-brief-actions"><button type="button" class="ws-text-button" data-action="brief-new-event">Add event</button><a href="/home/calendar/">Calendar</a></div>' +'</section>' +
    '<section class="ws-brief-card"><header><h3>Latest notes</h3>' + '</header>' +
    (notes || '<p class="ws-muted">No notes yet.</p>') +
    '<div class="ws-brief-actions"><button type="button" class="ws-text-button" data-action="brief-capture">Capture note</button><a href="/home/notes/">All notes</a></div>' +'</section>' +
    '<section class="ws-brief-card"><header><h3>Habits &amp; trackers</h3>' + '</header>' +
    (trackers || '<p class="ws-muted">No trackers yet.</p>') +
    '<div class="ws-brief-actions"><a href="/home/trackers/">All trackers</a></div>' +'</section>' +
    (isHubVisibleApp('folio') ? renderFolioDevice(folio.status, folio.snapshot) : '') +
    renderNotesDevice(notesSource.status, notesSource.snapshot) +
    (visibleLanguages.length ? '<section class="ws-brief-card ws-brief-languages"><header><h3>Language learning</h3>' +
    '</header>' +
    (languageMessage ? '<p class="ws-muted" role="status">' + esc(languageMessage) + '</p>' : '') +
    languageRows + (checkedAt && status !== 'signed-out' ?
    '<small class="ws-muted">Last checked this tab: ' + esc(new Date(checkedAt).toLocaleTimeString()) +
    '</small>' : '') +
    '</section>' : '') + '</div></section>';
}
