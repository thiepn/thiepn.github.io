import {uuid,validateNote,type HubNote} from './model';
import type {Note} from '../workspace/types';
export type MigrationSource='hub-quick'|'standalone';
export interface MigrationCandidate {source:MigrationSource;sourceId:string;note:HubNote|null;reason?:string}
export interface MigrationReceipt {source:MigrationSource;sourceId:string;note:HubNote;batch:string;importedAt:number;rolledBack?:boolean}
export interface MigrationRow extends MigrationCandidate {status:'ready'|'existing'|'conflict'|'unsupported'}
export interface MigrationPlan {rows:MigrationRow[];ready:number;existing:number;conflict:number;unsupported:number}
export const MAX_MIGRATION_BYTES=64*1024*1024;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const safe=(n:HubNote)=>{try{return validateNote(n);}catch{return null;}};
export function quickCandidates(records:readonly Note[]):MigrationCandidate[]{
 return records.map(n=>{const time=Date.parse(n.updatedAt);const note=safe({id:n.id.toLowerCase(),type:'text',title:n.title,content:n.body,category:'',createdAt:time,updatedAt:time,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1});return {source:'hub-quick',sourceId:n.id.toLowerCase(),note,...(!note?{reason:'Invalid or unsupported quick-note record'}:{})};});
}
export function legacyCandidates(raw:unknown):MigrationCandidate[]{
 if(!object(raw)||raw.format!=='thiepn.notes.backup'||!((raw.formatVersion===1&&raw.databaseVersion===1)||(raw.formatVersion===2&&[2,3].includes(Number(raw.databaseVersion))))||!object(raw.data))throw Error('Unsupported Notes backup format.');
 const data=raw.data;
 for(const k of ['notes','checklistItems','labels','noteLabels','attachments','revisions','settings',...(raw.formatVersion===2?['reminders']:[])])if(!Array.isArray(data[k]))throw Error('Incomplete Notes backup: '+k);
 const notes=data.notes as unknown[];if(notes.length>10000)throw Error('Backup exceeds the 10,000-note migration limit.');
 const related=new Set<string>(),labels=new Map<string,string>(),assigned=new Map<string,string[]>();
 for(const key of ['checklistItems','attachments','reminders'])for(const row of (data[key]??[]) as unknown[]){if(!object(row)||!uuid(row.noteId))throw Error('Invalid related record in backup.');related.add(row.noteId.toLowerCase());}
 for(const row of data.labels as unknown[]){if(!object(row)||!uuid(row.id)||typeof row.name!=='string'||labels.has(row.id.toLowerCase()))throw Error('Invalid label in backup.');labels.set(row.id.toLowerCase(),row.name);}
 for(const row of data.noteLabels as unknown[]){if(!object(row)||!uuid(row.noteId)||!uuid(row.labelId)||!labels.has(row.labelId.toLowerCase()))throw Error('Invalid note label in backup.');const names=assigned.get(row.noteId.toLowerCase())??[];names.push(labels.get(row.labelId.toLowerCase())!);assigned.set(row.noteId.toLowerCase(),names);}
 const seen=new Set<string>();
 return notes.map(row=>{
  if(!object(row)||!uuid(row.id)||seen.has(row.id.toLowerCase()))throw Error('Invalid or duplicate source note ID.');seen.add(row.id.toLowerCase());
  const base={source:'standalone' as const,sourceId:row.id.toLowerCase()};
  if(row.type!=='text'||related.has(row.id.toLowerCase()))return {...base,note:null,reason:'Checklist, attachment or reminder requires the original Notes app'};
  const category=[...new Set(assigned.get(row.id.toLowerCase())??[])].join(', ');
  const note=safe({id:row.id.toLowerCase(),type:'text',title:row.title,content:row.content,category,createdAt:row.createdAt,updatedAt:row.updatedAt,pinnedAt:row.pinnedAt,archivedAt:row.archivedAt,trashedAt:row.trashedAt,revision:row.revision} as HubNote);
  return {...base,note,...(!note?{reason:'Invalid record or category exceeds native limits'}:{})};
 });
}
const equivalent=(a:HubNote,b:HubNote)=>a.id===b.id&&a.title===b.title&&a.content===b.content&&a.category===b.category&&a.createdAt===b.createdAt&&a.updatedAt===b.updatedAt&&a.pinnedAt===b.pinnedAt&&a.archivedAt===b.archivedAt&&a.trashedAt===b.trashedAt;
export const receiptKey=(source:MigrationSource,id:string)=>source+':'+id;
export function planMigration(candidates:readonly MigrationCandidate[],existing:readonly HubNote[],receipts:readonly MigrationReceipt[]):MigrationPlan{
 const byId=new Map(existing.map(n=>[n.id,n])),bySource=new Map(receipts.map(r=>[receiptKey(r.source,r.sourceId),r])),seen=new Set<string>();
 const rows=candidates.map(c=>{let status:MigrationRow['status']='unsupported';let reason=c.reason;
  if(c.note){const r=bySource.get(receiptKey(c.source,c.sourceId)),old=byId.get(c.note.id);
   if(seen.has(c.note.id)){status='conflict';reason='Duplicate target ID in preview';}
   else if(r){status=equivalent(r.note,c.note)?'existing':'conflict';reason=r.rolledBack?'Previously rolled back; source retained':'Previously imported; no overwrite';}
   else if(old){status=equivalent(old,c.note)?'existing':'conflict';reason='Target ID already exists; no overwrite';}
   else status='ready';seen.add(c.note.id);
  }
  return {...c,status,...(reason?{reason}:{})};
 });
 return {rows,ready:rows.filter(r=>r.status==='ready').length,existing:rows.filter(r=>r.status==='existing').length,conflict:rows.filter(r=>r.status==='conflict').length,unsupported:rows.filter(r=>r.status==='unsupported').length};
}
export function migrationSummary(p:MigrationPlan){return p.ready+' ready · '+p.existing+' already present · '+p.conflict+' conflicts · '+p.unsupported+' unsupported';}
