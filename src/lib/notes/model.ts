/** Compatible text-note fields from Notes, with a local-only category.
 * No legacy database, cloud record or shared workspace snapshot is modified. */
export interface HubNote {
  id:string; type:'text'; title:string; content:string; category:string;
  createdAt:number; updatedAt:number; pinnedAt:number|null; archivedAt:number|null;
  trashedAt:number|null; revision:number;
}
export type NotePatch=Partial<Pick<HubNote,'title'|'content'|'category'|'pinnedAt'|'archivedAt'|'trashedAt'>>;
export const MAX_NOTE_BYTES=2*1024*1024;
export const MAX_TITLE=500;
const bytes=(s:string)=>new TextEncoder().encode(s).length;
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const nonnegativeInteger=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const time=(v:unknown):v is number=>nonnegativeInteger(v)&&v<=8640000000000000;
const optionalTime=(v:unknown)=>v===null||time(v);
export function validateNote(v:unknown):HubNote {
 const n=v as HubNote;
 if(!n||!uuid(n.id)||n.type!=='text'||typeof n.title!=='string'||n.title.length>MAX_TITLE||
 typeof n.content!=='string'||bytes(n.content)>MAX_NOTE_BYTES||typeof n.category!=='string'||n.category.length>100||
 !time(n.createdAt)||!time(n.updatedAt)||n.updatedAt<n.createdAt||!nonnegativeInteger(n.revision)||n.revision<1||
 !optionalTime(n.pinnedAt)||!optionalTime(n.archivedAt)||!optionalTime(n.trashedAt)||
 (n.trashedAt!==null&&(n.pinnedAt!==null||n.archivedAt!==null))||(n.archivedAt!==null&&n.pinnedAt!==null))
 throw new Error('Invalid note record. Existing data was left untouched.');
 return n;
}
export function newNote(id:string,now:number,initial:Pick<HubNote,'title'|'content'|'category'>={title:'',content:'',category:''}):HubNote {
 return validateNote({id,type:'text',...initial,createdAt:now,updatedAt:now,pinnedAt:null,archivedAt:null,trashedAt:null,revision:1});
}
export function patchNote(note:HubNote,patch:NotePatch,now:number):HubNote {
 const next={...note,...patch};
 if(next.trashedAt!==null){next.archivedAt=null;next.pinnedAt=null;}
 if(next.archivedAt!==null)next.pinnedAt=null;
 if(Object.keys(patch).every(k=>next[k as keyof HubNote]===note[k as keyof HubNote]))return note;
 return validateNote({...next,revision:note.revision+1,updatedAt:Math.max(now,note.updatedAt+1)});
}
export type NoteView='active'|'archive'|'trash';
export function findNotes(notes:readonly HubNote[],query='',view:NoteView='active',category=''):HubNote[]{
 const tokens=query.normalize('NFKC').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 return notes.filter(n=>(view==='trash'?n.trashedAt!==null:view==='archive'?n.trashedAt===null&&n.archivedAt!==null:n.trashedAt===null&&n.archivedAt===null)
 &&(!category||n.category===category)&&tokens.every(t=>(n.title+' '+n.content+' '+n.category).normalize('NFKC').toLocaleLowerCase().includes(t)))
 .sort((a,b)=>Number(b.pinnedAt!==null)-Number(a.pinnedAt!==null)||b.updatedAt-a.updatedAt||a.id.localeCompare(b.id));
}
export const noteTitle=(n:HubNote)=>n.title.trim()||n.content.trim().split('\n')[0]?.slice(0,80)||'Untitled';
export const markdownFilename=(n:HubNote)=>(noteTitle(n).replace(/[^\p{L}\p{N} ._-]/gu,'_').trim().slice(0,80)||'note')+'.md';
