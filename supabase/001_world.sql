-- Run once in the Supabase SQL Editor, then run 002_seed_current.sql.
create table if not exists public.world_state (
  id integer primary key check (id=1),
  revision bigint not null default 0
);
create table if not exists public.world_terrain_types (
  id text primary key, walkable boolean not null
);
create table if not exists public.world_tiles (
  x bigint not null, z bigint not null,
  type text not null references public.world_terrain_types(id),
  primary key (x,z)
);
create table if not exists public.world_changes (
  revision bigint primary key, tiles jsonb not null
);
create table if not exists public.world_specs (
  id text primary key, spec jsonb not null
);
create table if not exists public.world_residents (
  id text primary key, spec jsonb not null, path jsonb not null,
  speed double precision not null, started_at timestamptz not null default now()
);

alter table public.world_state enable row level security;
alter table public.world_terrain_types enable row level security;
alter table public.world_tiles enable row level security;
alter table public.world_changes enable row level security;
alter table public.world_specs enable row level security;
alter table public.world_residents enable row level security;

-- The shared world is readable by all visitors.
do $$
declare t text;
begin
  foreach t in array array['world_state','world_terrain_types','world_tiles','world_changes','world_specs','world_residents'] loop
    execute format('drop policy if exists world_read on public.%I',t);
    execute format('create policy world_read on public.%I for select to anon, authenticated using (true)',t);
    execute format('grant select on public.%I to anon, authenticated',t);
  end loop;
end $$;

create or replace function public.world_get() returns jsonb
language sql stable set search_path=public as $$
  select jsonb_build_object(
    'size',null,'origin',jsonb_build_object('x',7,'z',7),
    'revision',s.revision,'server_now',now(),
    'tiles',coalesce((select jsonb_agg(jsonb_build_object('x',x,'z',z,'type',type) order by z,x)
                      from world_tiles),'[]'::jsonb))
  from world_state s where id=1
$$;

create or replace function public.world_changes_since(p_revision bigint) returns jsonb
language sql stable set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'tiles',tiles) order by revision),'[]'::jsonb)
  from world_changes where revision>p_revision
$$;

create or replace function public.world_place_tiles(p_tiles jsonb,p_type text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare rev bigint; pending_count integer; reached integer; added jsonb;
begin
  select revision into rev from world_state where id=1 for update;
  if not found then raise exception 'World has not been initialized.'; end if;
  if p_type='world_tree' or not exists(select 1 from world_terrain_types where id=p_type) then
    raise exception 'Unknown terrain type.';
  end if;
  if jsonb_typeof(p_tiles) is distinct from 'array' or jsonb_array_length(p_tiles) not between 1 and 4096 then
    raise exception 'Invalid placement region.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_tiles) p
    where coalesce(p->>'x','') !~ '^-?[0-9]+$' or coalesce(p->>'z','') !~ '^-?[0-9]+$') then
    raise exception 'Invalid coordinates.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_tiles) p
    where abs((p->>'x')::numeric)>9007199254740991 or abs((p->>'z')::numeric)>9007199254740991) then
    raise exception 'Invalid coordinates.';
  end if;
  with pending as (
    select distinct (p->>'x')::bigint x,(p->>'z')::bigint z from jsonb_array_elements(p_tiles) p
    where not exists(select 1 from world_tiles t where t.x=(p->>'x')::bigint and t.z=(p->>'z')::bigint)
  ) select count(*) into pending_count from pending;
  if pending_count=0 then raise exception 'These tiles are already occupied.'; end if;
  with recursive pending as (
    select distinct (p->>'x')::bigint x,(p->>'z')::bigint z from jsonb_array_elements(p_tiles) p
    where not exists(select 1 from world_tiles t where t.x=(p->>'x')::bigint and t.z=(p->>'z')::bigint)
  ), connected(x,z) as (
    select p.x,p.z from pending p where exists(
      select 1 from world_tiles t where
       (t.x=p.x-1 and t.z=p.z) or (t.x=p.x+1 and t.z=p.z) or
       (t.x=p.x and t.z=p.z-1) or (t.x=p.x and t.z=p.z+1))
    union
    select p.x,p.z from connected c join pending p on abs(p.x-c.x)+abs(p.z-c.z)=1
  ) select count(*) into reached from connected;
  if reached<>pending_count then raise exception 'All new tiles must connect to the existing land.'; end if;
  with pending as (
    select distinct (p->>'x')::bigint x,(p->>'z')::bigint z from jsonb_array_elements(p_tiles) p
    where not exists(select 1 from world_tiles t where t.x=(p->>'x')::bigint and t.z=(p->>'z')::bigint)
  ), inserted as (
    insert into world_tiles(x,z,type) select x,z,p_type from pending returning x,z,type
  ) select jsonb_agg(to_jsonb(inserted)) into added from inserted;
  rev:=rev+1;
  update world_state set revision=rev where id=1;
  insert into world_changes(revision,tiles) values(rev,added);
  return jsonb_build_object('revision',rev,'tiles',added);
end $$;

create or replace function public.world_save_specs(p_specs jsonb,p_overwrite boolean default true) returns void
language plpgsql security definer set search_path=public as $$
begin
  if jsonb_typeof(p_specs) is distinct from 'array' then raise exception 'Invalid specs.'; end if;
  if exists(select 1 from jsonb_array_elements(p_specs) s
    where coalesce(trim(s->>'character_id'),'')='' or coalesce(trim(s->>'name'),'')='') then
    raise exception 'Each spec needs a character_id and name.';
  end if;
  insert into world_specs(id,spec)
    select s->>'character_id',s from jsonb_array_elements(p_specs) s
    on conflict(id) do update set spec=excluded.spec where p_overwrite;
end $$;

create or replace function public.world_specs_get() returns jsonb
language sql stable set search_path=public as $$
  select coalesce(jsonb_agg(spec order by id),'[]'::jsonb) from world_specs
$$;

create or replace function public.world_clock() returns timestamptz
language sql volatile as $$ select clock_timestamp() $$;

create or replace function public.world_residents_get() returns jsonb
language sql stable set search_path=public as $$
  select coalesce(jsonb_agg(to_jsonb(r) order by started_at,id),'[]'::jsonb) from world_residents r
$$;

create or replace function public.world_add_resident(p_id text,p_spec jsonb,p_path jsonb,p_speed double precision) returns void
language plpgsql security definer set search_path=public as $$
begin
  if coalesce(trim(p_id),'')='' or coalesce(trim(p_spec->>'character_id'),'')='' or coalesce(trim(p_spec->>'name'),'')='' then
    raise exception 'Invalid resident.';
  end if;
  if jsonb_typeof(p_path) is distinct from 'array' or jsonb_array_length(p_path) not between 1 and 300 then
    raise exception 'Invalid route.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_path) p
    where coalesce(p->>'x','') !~ '^-?[0-9]+$' or coalesce(p->>'z','') !~ '^-?[0-9]+$') then
    raise exception 'Invalid route coordinates.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_path) p
    left join world_tiles t on t.x=(p->>'x')::bigint and t.z=(p->>'z')::bigint
    left join world_terrain_types b on b.id=t.type where b.walkable is distinct from true) then
    raise exception 'Route must stay on walkable land.';
  end if;
  if exists(
    select 1 from (
      select (p->>'x')::bigint x,(p->>'z')::bigint z,
        lag((p->>'x')::bigint) over(order by n) px,
        lag((p->>'z')::bigint) over(order by n) pz
      from jsonb_array_elements(p_path) with ordinality as a(p,n)
    ) v where px is not null and abs(x-px)+abs(z-pz)<>1
  ) then raise exception 'Route must use adjacent tiles.'; end if;
  insert into world_residents(id,spec,path,speed) values(p_id,p_spec,p_path,greatest(.2,least(3,coalesce(p_speed,1.2))));
end $$;

create or replace function public.world_remove_resident(p_id text) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  delete from world_residents where id=p_id;
  return found;
end $$;

-- Publish small change notifications. Clients fetch the corresponding snapshots or deltas.
do $$
declare t text;
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach t in array array['world_state','world_residents','world_specs'] loop
      if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
                    and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I',t);
      end if;
    end loop;
  end if;
end $$;
