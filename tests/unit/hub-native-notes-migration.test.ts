import {describe,it,expect} from 'vitest';
import {legacyCandidates,quickCandidates,planMigration} from '../../src/lib/notes/migration';
import {newNote} from '../../src/lib/notes/model';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
const note=newNote(a,100,{title:'Reflection',content:'한국어\n**Markdown**',category:''});
const backup=(notes:unknown[],related:unknown[]=[])=>({format:'thiepn.notes.backup',formatVersion:2,databaseVersion:3,data:{notes,checklistItems:[],labels:[],noteLabels:[],attachments:related,revisions:[],settings:[],reminders:[]}});
describe('native migration',()=>{
 it('preserves text, dates and lifecycle without mutating source',()=>{
  const raw=backup([{...note,pinnedAt:100}]);const before=JSON.stringify(raw);
  const [candidate]=legacyCandidates(raw);expect(candidate?.note).toEqual({...note,pinnedAt:100});
  expect(JSON.stringify(raw)).toBe(before);
  expect(planMigration([candidate!],[],[]).ready).toBe(1);
 });
 it('preserves unsupported sources and rejects duplicate or malformed backup',()=>{
  expect(legacyCandidates(backup([note,{...note,id:b,type:'checklist'}],[{noteId:a}])).every(c=>c.note===null)).toBe(true);
  expect(()=>legacyCandidates(backup([note,note]))).toThrow(/duplicate/);
  expect(()=>legacyCandidates({format:'thiepn.notes.backup'})).toThrow();
 });
 it('never overwrites collisions or reimports a receipt, including rollback',()=>{
  const candidates=legacyCandidates(backup([note]));
  expect(planMigration(candidates,[{...note,title:'Edited'}],[]).conflict).toBe(1);
  expect(planMigration(candidates,[note],[]).existing).toBe(1);
  expect(planMigration(candidates,[],[{source:'standalone',sourceId:a,note,batch:b,importedAt:100,rolledBack:true}]).existing).toBe(1);
  expect(planMigration([...candidates,...candidates],[],[]).conflict).toBe(1);
 });
 it('copies old quick notes with original IDs and timestamps',()=>{
  expect(quickCandidates([{id:a,title:'Quick',body:'Body',updatedAt:'2025-01-01T00:00:00.000Z'}])[0]?.note).toMatchObject({id:a,title:'Quick',content:'Body',createdAt:1735689600000,updatedAt:1735689600000});
 });
});
it('normalizes UUID spelling for server keys and preserves attachment exclusion across case',()=>{
 const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', upper=id.toUpperCase(), n={...note,id:upper};
 expect(legacyCandidates(backup([n]))[0]?.note?.id).toBe(id);
 expect(legacyCandidates(backup([n],[{noteId:id}]))[0]?.note).toBeNull();
 expect(()=>legacyCandidates(backup([n,{...n,id}]))).toThrow(/duplicate/);
 expect(legacyCandidates(backup([{...n,updatedAt:Number.MAX_SAFE_INTEGER}]))[0]?.note).toBeNull();
});
