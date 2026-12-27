import {describe,it,expect} from 'vitest';
import {findNotes,newNote,patchNote,validateNote,MAX_NOTE_BYTES,noteTitle,markdownFilename} from '../../src/lib/notes/model';
import {HubNotesRepository} from '../../src/lib/notes/repository';
const id='a0000000-0000-4000-8000-000000000001';
describe('native Hub notes record contract',()=>{
 it('preserves identity and advances revision and monotonic time',()=>{const n=newNote(id,100);const next=patchNote(n,{title:'Thought',content:'한국어'},90);expect(next).toMatchObject({id,createdAt:100,updatedAt:101,revision:2});expect(patchNote(next,{title:'Thought'},200)).toBe(next);});
 it('keeps long-form writing beyond old workspace limits',()=>{const n=newNote(id,100,{title:'Long',content:'a'.repeat(22000),category:'Study'});expect(n.content.length).toBe(22000);expect(()=>patchNote(n,{content:'a'.repeat(MAX_NOTE_BYTES+1)},101)).toThrow();});
 it('maintains mutually exclusive lifecycle and pin state',()=>{let n=patchNote(newNote(id,100),{pinnedAt:100},101);n=patchNote(n,{archivedAt:102},102);expect(n.pinnedAt).toBeNull();n=patchNote(n,{trashedAt:103},103);expect(n.archivedAt).toBeNull();expect(findNotes([n])).toEqual([]);expect(findNotes([n],'','trash')).toEqual([n]);expect(findNotes([patchNote(n,{trashedAt:null},104)])).toHaveLength(1);});
 it('searches normalized text and category without mixing archive',()=>{const n=newNote(id,100,{title:'A',content:'한국어 ＦＯＯ',category:'Study'});expect(findNotes([n],'foo 한국어','active','Study')).toEqual([n]);expect(findNotes([patchNote(n,{archivedAt:101},101)],'foo')).toEqual([]);});
 it('rejects invalid data and owner scope',()=>{expect(()=>validateNote({...newNote(id,100),revision:0})).toThrow();expect(()=>new HubNotesRepository('user:bad')).toThrow();expect(noteTitle(newNote(id,100))).toBe('Untitled');expect(markdownFilename(newNote(id,100,{title:'A/B',content:'',category:''}))).toBe('A_B.md');});
});
it('rejects timestamps outside the valid Date range before they can break rendering',()=>{
 expect(()=>validateNote({...newNote(id,100),updatedAt:Number.MAX_SAFE_INTEGER})).toThrow();
 expect(()=>validateNote({...newNote(id,100),pinnedAt:Number.MAX_SAFE_INTEGER})).toThrow();
});
