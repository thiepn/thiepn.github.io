import {hubRpc} from './hub-account';
import type {NotesTransport} from '../lib/notes/sync';
export function nativeNotesTransport(owner:string):NotesTransport {
 return {
  list:(after,signal)=>hubRpc(owner,'list_thiepn_hub_native_notes',{p_after:after},signal),
  read:(id,signal)=>hubRpc(owner,'read_thiepn_hub_native_note',{p_id:id},signal),
  push:(note,base,signal)=>hubRpc(owner,'sync_thiepn_hub_native_note',{p_id:note.id,p_base_version:base,p_note:note},signal),
 };
}
