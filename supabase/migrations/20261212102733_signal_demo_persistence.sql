-- Optional fictional demo storage on the existing RLS-protected tables.
alter table public.health_observations
  add column initial_trend text check (initial_trend in ('improving','unchanged','worsening')),
  add column status_recorded_at timestamptz;
alter table public.follow_ups add column cancelled_at timestamptz;

-- Related rows must belong to the same user as the observation.
alter table public.health_observations add unique (id, user_id);
alter table public.follow_ups
  add constraint follow_up_owner foreign key (observation_id, user_id)
  references public.health_observations (id, user_id) on delete cascade not valid;
alter table public.observation_notes
  add constraint observation_note_owner foreign key (observation_id, user_id)
  references public.health_observations (id, user_id) on delete cascade not valid;

grant select, insert, update, delete on public.profiles, public.health_observations,
  public.observation_notes, public.follow_ups, public.functional_checkins,
  public.preventive_actions, public.consultations to authenticated;

create function public.read_signal_demo() returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  profile public.profiles%rowtype;
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') is distinct from 'true' then
    raise exception 'An anonymous SIGNAL demo session is required' using errcode = '42501';
  end if;
  select * into profile from public.profiles where id = owner_id;
  if not found or not (profile.preferences ? 'signal_demo_revision') then
    return null;
  end if;
  return jsonb_build_object(
    'revision', profile.preferences->'signal_demo_revision',
    'display_name', profile.display_name,
    'clock_offset', profile.preferences->'signal_demo_clock',
    'questions', profile.preferences->'signal_demo_questions',
    'observations', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.created_at, row.id), '[]'::jsonb) from public.health_observations row where user_id = owner_id),
    'notes', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.created_at, row.id), '[]'::jsonb) from public.observation_notes row where user_id = owner_id),
    'follow_ups', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.scheduled_at, row.id), '[]'::jsonb) from public.follow_ups row where user_id = owner_id),
    'checkins', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.created_at, row.id), '[]'::jsonb) from public.functional_checkins row where user_id = owner_id),
    'preventive', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.scheduled_date, row.id), '[]'::jsonb) from public.preventive_actions row where user_id = owner_id),
    'consultations', (select coalesce(jsonb_agg(to_jsonb(row) - 'user_id' order by row.date, row.id), '[]'::jsonb) from public.consultations row where user_id = owner_id)
  );
end;
$$;

create function public.save_signal_demo(expected_revision integer, request_id uuid, demo jsonb) returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  current_revision integer;
  initialized_profile uuid;
  payload_hash text;
  preferences jsonb;
  rows jsonb;
  target text;
  data_keys constant text[] := array['observations','notes','follow_ups','checkins','preventive','consultations'];
  tables constant text[] := array['health_observations','observation_notes','follow_ups','functional_checkins','preventive_actions','consultations'];
begin
  if owner_id is null or (auth.jwt()->>'is_anonymous') is distinct from 'true' then
    raise exception 'An anonymous SIGNAL demo session is required' using errcode = '42501';
  end if;
  if request_id is null or expected_revision is null or expected_revision < 0
     or jsonb_typeof(demo) is distinct from 'object' or octet_length(demo::text) > 524288
     or jsonb_typeof(demo->'questions') is distinct from 'array'
     or jsonb_typeof(demo->'clock_offset') is distinct from 'number'
     or (demo->>'clock_offset')::integer not between 0 and 3650 then
    raise exception 'Invalid demo payload' using errcode = '22023';
  end if;
  foreach target in array data_keys loop
    if jsonb_typeof(demo->target) is distinct from 'array' or jsonb_array_length(demo->target) > 500 then
      raise exception 'Invalid demo collection' using errcode = '22023';
    end if;
  end loop;

  -- Claim a new demo account only if it has no profile or existing health data.
  insert into public.profiles (id) values (owner_id) on conflict (id) do nothing
    returning id into initialized_profile;
  select p.preferences into preferences from public.profiles p where id = owner_id for update;
  current_revision := coalesce((preferences->>'signal_demo_revision')::integer, 0);
  payload_hash := encode(sha256(convert_to(demo::text, 'UTF8')), 'hex');
  if preferences->>'signal_demo_request' = request_id::text then
    if expected_revision = current_revision - 1
       and preferences->>'signal_demo_payload_hash' = payload_hash then
      return current_revision;
    end if;
    raise exception 'Demo request does not match the saved revision and payload' using errcode = 'PT409';
  end if;
  if current_revision <> expected_revision then
    raise exception 'Demo revision changed' using errcode = 'PT409';
  end if;
  if current_revision = 0 then
    if initialized_profile is null then
      raise exception 'Existing profile cannot be claimed by a demo' using errcode = '42501';
    end if;
    foreach target in array tables loop
      execute format('select to_jsonb(exists(select 1 from public.%I where user_id = $1))', target) into rows using owner_id;
      if rows = 'true'::jsonb then
        raise exception 'Existing account records cannot be replaced by a demo' using errcode = '42501';
      end if;
    end loop;
  end if;
  if exists (
    select 1 from jsonb_array_elements(demo->'consultations') as c(value)
    cross join lateral jsonb_array_elements_text(c.value->'observation_ids') as ref(id)
    where not exists (select 1 from jsonb_array_elements(demo->'observations') as o(value) where o.value->>'id' = ref.id)
  ) then
    raise exception 'Unknown consultation observation' using errcode = '23503';
  end if;

  -- Replace one small demo snapshot atomically. There is no cross-profile reset.
  foreach target in array tables loop
    execute format('delete from public.%I where user_id = $1', target) using owner_id;
  end loop;
  for i in 1..array_length(tables, 1) loop
    target := tables[i];
    select coalesce(jsonb_agg(value || jsonb_build_object('user_id', owner_id)), '[]'::jsonb)
      into rows from jsonb_array_elements(demo->data_keys[i]);
    execute format('insert into public.%1$I select * from jsonb_populate_recordset(null::public.%1$I, $1)', target) using rows;
  end loop;
  update public.profiles p set display_name = left(demo->>'display_name', 100),
    preferences = p.preferences || jsonb_build_object(
      'signal_demo_revision', current_revision + 1, 'signal_demo_request', request_id,
      'signal_demo_payload_hash', payload_hash,
      'signal_demo_questions', demo->'questions', 'signal_demo_clock', demo->'clock_offset'
    ) where id = owner_id;
  return current_revision + 1;
end;
$$;

revoke all on function public.read_signal_demo(), public.save_signal_demo(integer, uuid, jsonb) from public, anon;
grant execute on function public.read_signal_demo(), public.save_signal_demo(integer, uuid, jsonb) to authenticated;
