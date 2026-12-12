-- SIGNAL — initial schema (brief §12).
-- Every user-owned table is protected by row-level security: a user can only
-- read and write their own rows. Synthetic data only during the hackathon.
-- Field names mirror app/src/lib/types.ts (camelCase there, snake_case here).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- reference data
create table public.body_regions (
  id text primary key,                -- e.g. 'lower-back'
  name text not null,
  bilateral boolean not null default false,
  body_views text[] not null,         -- {'front','back'}
  category text not null              -- head-neck | upper-limb | torso | lower-limb
);

insert into public.body_regions (id, name, bilateral, body_views, category) values
  ('head', 'Head', false, '{front,back}', 'head-neck'),
  ('neck', 'Neck', false, '{front,back}', 'head-neck'),
  ('shoulders', 'Shoulders', true, '{front,back}', 'upper-limb'),
  ('arms', 'Arms', true, '{front,back}', 'upper-limb'),
  ('elbows', 'Elbows', true, '{front,back}', 'upper-limb'),
  ('wrists-hands', 'Wrists & hands', true, '{front,back}', 'upper-limb'),
  ('chest', 'Chest', false, '{front}', 'torso'),
  ('abdomen', 'Abdomen', false, '{front}', 'torso'),
  ('upper-back', 'Upper back', false, '{back}', 'torso'),
  ('lower-back', 'Lower back', false, '{back}', 'torso'),
  ('hips', 'Hips', true, '{front,back}', 'lower-limb'),
  ('thighs', 'Thighs', true, '{front,back}', 'lower-limb'),
  ('knees', 'Knees', true, '{front,back}', 'lower-limb'),
  ('calves', 'Calves & shins', true, '{front,back}', 'lower-limb'),
  ('ankles', 'Ankles', true, '{front,back}', 'lower-limb'),
  ('feet', 'Feet', true, '{front,back}', 'lower-limb');

-- ---------------------------------------------------------------- observations
create table public.health_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body_region_id text not null references public.body_regions (id),
  side text not null default 'center' check (side in ('left','right','both','center')),
  sensation text not null,
  description text not null default '',
  onset_date date,
  reported_intensity smallint not null check (reported_intensity between 0 and 10),
  frequency text not null check (frequency in ('constant','occasional')),
  previous_episodes text not null default 'unsure' check (previous_episodes in ('yes','no','unsure')),
  routine_changes text[] not null default '{}',
  functional_impact text not null check (functional_impact in ('none','mild','moderate','severe')),
  trend text not null default 'unchanged' check (trend in ('improving','unchanged','worsening')),
  discussed_with_professional boolean not null default false,
  -- User-reported progression. Never a medical severity.
  status text not null default 'active' check (status in ('active','improving','resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.health_observations (user_id, body_region_id, created_at desc);

create table public.observation_notes (
  id uuid primary key default gen_random_uuid(),
  observation_id uuid not null references public.health_observations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- follow-ups
create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  observation_id uuid not null references public.health_observations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  scheduled_at timestamptz not null,
  completed_at timestamptz,
  reported_intensity smallint check (reported_intensity between 0 and 10),
  progression text check (progression in ('resolved','improved','unchanged','worsened')),
  functional_impact text check (functional_impact in ('none','mild','moderate','severe')),
  notes text,
  status text not null default 'scheduled' check (status in ('scheduled','completed','skipped'))
);
create index on public.follow_ups (user_id, status, scheduled_at);

-- ---------------------------------------------------------------- functional check-ins
create table public.functional_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mobility_rating smallint not null check (mobility_rating between 1 and 5),
  energy_rating smallint not null check (energy_rating between 1 and 5),
  sleep_quality smallint not null check (sleep_quality between 1 and 5),
  daily_functioning smallint not null check (daily_functioning between 1 and 5),
  activity_rating smallint not null check (activity_rating between 1 and 5),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- preventive care
create table public.preventive_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null default '',
  source text not null default 'Recorded by user',
  scheduled_date date,
  completed_at timestamptz,
  status text not null default 'planned' check (status in ('planned','completed'))
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  professional text not null,
  observation_ids uuid[] not null default '{}',
  notes text not null default ''
);

-- ---------------------------------------------------------------- AI summaries
create table public.health_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  summary_text text not null,
  observation_references uuid[] not null default '{}',
  generated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
do $$
declare t text;
begin
  foreach t in array array[
    'health_observations','observation_notes','follow_ups','functional_checkins',
    'preventive_actions','consultations','health_summaries'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows: select" on public.%I for select using (auth.uid() = user_id)', t);
    execute format('create policy "own rows: insert" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "own rows: update" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "own rows: delete" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

alter table public.body_regions enable row level security;
create policy "regions are public" on public.body_regions for select using (true);

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger observations_touch before update on public.health_observations
  for each row execute function public.touch_updated_at();
