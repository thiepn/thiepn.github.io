-- N03: review-only Account database handoff. Do not run against production yet.
-- Prerequisite: the deployed private.hub_workspace_owner(text) gate.
-- No legacy Notes table, grants, workspace snapshot or live rows are modified.
begin;
create table private.hub_native_notes (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 version bigint not null check (version between 1 and 9007199254740991),
 note jsonb not null,
 bytes integer not null check (bytes between 1 and 13000000),
 primary key(user_id,id)
);
alter table private.hub_native_notes enable row level security;
revoke all on private.hub_native_notes from public, anon, authenticated;

-- Explicitly validate untrusted note data before it enters the private table.
create function private.hub_native_note_valid(p_id uuid,p_note jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare k text; s text; n bigint;
begin
 if p_id is null or p_note is null or jsonb_typeof(p_note) is distinct from 'object' then return false; end if;
 if not (p_note ?& array['id','type','title','content','category','createdAt','updatedAt','pinnedAt','archivedAt','trashedAt','revision'])
 or exists(select 1 from jsonb_object_keys(p_note) x where x not in ('id','type','title','content','category','createdAt','updatedAt','pinnedAt','archivedAt','trashedAt','revision'))
 or p_note->>'id' is distinct from p_id::text or p_note->>'type' is distinct from 'text' then return false; end if;
 foreach k in array array['title','content','category'] loop
  if jsonb_typeof(p_note->k) is distinct from 'string' then return false; end if;
 end loop;
 if octet_length(p_note->>'content')>2097152 or octet_length(p_note::text)>13000000 then return false; end if;
 foreach k in array array['title','category'] loop
  s:=p_note->>k;
  if length(s)+(select count(*) from generate_series(1,length(s)) i where ascii(substr(s,i,1))>65535) > (case k when 'title' then 500 else 100 end) then return false; end if;
 end loop;
 foreach k in array array['createdAt','updatedAt','revision','pinnedAt','archivedAt','trashedAt'] loop
  if k in ('pinnedAt','archivedAt','trashedAt') and p_note->k='null'::jsonb then continue; end if;
  if jsonb_typeof(p_note->k) is distinct from 'number' or coalesce(p_note->>k,'') !~ '^[0-9]{1,16}$' then return false; end if;
  n:=(p_note->>k)::bigint;
  if n>9007199254740991 or (k='revision' and n<1) or (k<>'revision' and n>8640000000000000) then return false; end if;
 end loop;
 if (p_note->>'updatedAt')::bigint<(p_note->>'createdAt')::bigint
 or (p_note->>'trashedAt' is not null and (p_note->>'pinnedAt' is not null or p_note->>'archivedAt' is not null))
 or (p_note->>'archivedAt' is not null and p_note->>'pinnedAt' is not null) then return false; end if;
 return true;
end $$;
revoke all on function private.hub_native_note_valid(uuid,jsonb) from public,anon,authenticated;

-- Only public RPC entry points; no table is exposed and no caller supplies an owner.
-- The existing gate checks live session, registered Hub client, connection, grants,
-- account restrictions and deletion status. Explicit grants match the existing Hub RPCs.
create function public.list_thiepn_hub_native_notes(p_after uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=private.hub_workspace_owner('app_data.read'); items jsonb;
begin
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'version',r.version) order by r.id),'[]'::jsonb) into items
 from (select id,version from private.hub_native_notes where user_id=u and (p_after is null or id>p_after) order by id limit 200) r;
 return jsonb_build_object('owner',u,'items',items);
end $$;
create function public.read_thiepn_hub_native_note(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=private.hub_workspace_owner('app_data.read'); r private.hub_native_notes%rowtype;
begin
 select * into r from private.hub_native_notes where user_id=u and id=p_id;
 if not found then raise exception 'native_note_not_found' using errcode='22023'; end if;
 return jsonb_build_object('owner',u,'id',r.id,'version',r.version,'note',r.note);
end $$;
create function public.sync_thiepn_hub_native_note(p_id uuid,p_base_version bigint,p_note jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=private.hub_workspace_owner('app_data.write'); r private.hub_native_notes%rowtype; v bigint; sz integer;
begin
 perform private.hub_workspace_owner('app_data.read');
 if p_base_version is null or p_base_version<0 or p_base_version>=9007199254740991 or not private.hub_native_note_valid(p_id,p_note) then
  raise exception 'native_note_invalid' using errcode='22023';
 end if;
 -- Same per-owner lock covers first insert, CAS and quota checks.
 perform pg_advisory_xact_lock(hashtextextended(u::text,12025));
 select * into r from private.hub_native_notes where user_id=u and id=p_id for update;
 v:=coalesce(r.version,0);
 if v<>p_base_version then
  -- A retry of a committed identical write is safe even if the response was lost.
  if v=p_base_version+1 and r.note=p_note then return jsonb_build_object('owner',u,'id',p_id,'status','applied','version',v); end if;
  if v=0 then raise exception 'native_note_history_missing' using errcode='22023'; end if;
  return jsonb_build_object('owner',u,'id',p_id,'status','conflict','version',v);
 end if;
 sz:=octet_length(p_note::text);
 if (v=0 and (select count(*) from private.hub_native_notes where user_id=u)>=10000)
 or (select coalesce(sum(bytes),0) from private.hub_native_notes where user_id=u)-coalesce(r.bytes,0)+sz>67108864 then
  raise exception 'native_note_capacity' using errcode='54000';
 end if;
 v:=v+1;
 insert into private.hub_native_notes(user_id,id,version,note,bytes) values(u,p_id,v,p_note,sz)
 on conflict(user_id,id) do update set version=excluded.version,note=excluded.note,bytes=excluded.bytes;
 return jsonb_build_object('owner',u,'id',p_id,'status','applied','version',v);
end $$;
revoke all on function public.list_thiepn_hub_native_notes(uuid),public.read_thiepn_hub_native_note(uuid),public.sync_thiepn_hub_native_note(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.list_thiepn_hub_native_notes(uuid),public.read_thiepn_hub_native_note(uuid),public.sync_thiepn_hub_native_note(uuid,bigint,jsonb) to authenticated;
commit;
