-- 1. Extra columns on alerts (keeps your existing columns)
alter table public.alerts add column if not exists case_code text;
alter table public.alerts add column if not exists approx_lat double precision;
alter table public.alerts add column if not exists approx_lng double precision;
alter table public.alerts add column if not exists current_radius int not null default 100;
alter table public.alerts add column if not exists resolved_at timestamptz;

-- 2. Fix the alerts policies
drop policy if exists "Survivors can cancel own alerts" on public.alerts;

create policy "Survivors can update own alerts" on public.alerts
for update to authenticated
using (auth.uid() = survivor_id)
with check (auth.uid() = survivor_id);

create policy "Signed-in users can view live alerts" on public.alerts
for select to authenticated
using (status in ('active', 'accepted'));

-- 3. Other tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text,
  travel_mode text not null default 'foot',
  available boolean not null default false,
  last_lat double precision, last_lng double precision,
  last_seen timestamptz,
  role text not null default 'user'
);

create table if not exists public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, phone text not null
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null, type text not null,
  lat double precision, lng double precision,
  woreda text, phone text
);

create table if not exists public.alert_locations (
  id bigserial primary key,
  alert_id uuid not null references public.alerts(id) on delete cascade,
  lat double precision not null, lng double precision not null,
  created_at timestamptz not null default now()
);

create table if not exists public.alert_acceptances (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.alerts(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  eta_minutes int,
  created_at timestamptz not null default now(),
  unique (alert_id, user_id)
);

create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.alerts(id) on delete cascade,
  file_path text, sha256 text,
  started_at timestamptz, ended_at timestamptz
);

-- 4. Row Level Security
alter table public.profiles enable row level security;
alter table public.trusted_contacts enable row level security;
alter table public.services enable row level security;
alter table public.alert_locations enable row level security;
alter table public.alert_acceptances enable row level security;
alter table public.recordings enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "own contacts" on public.trusted_contacts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "services public" on public.services for select using (true);

create policy "location insert by survivor" on public.alert_locations
for insert to authenticated
with check (exists (select 1 from public.alerts a
  where a.id = alert_id and a.survivor_id = auth.uid()));

create policy "location read by survivor or acceptor" on public.alert_locations
for select to authenticated
using (
  exists (select 1 from public.alerts a
    where a.id = alert_locations.alert_id and a.survivor_id = auth.uid())
  or exists (select 1 from public.alert_acceptances x
    where x.alert_id = alert_locations.alert_id and x.user_id = auth.uid())
);

create policy "accept insert" on public.alert_acceptances
for insert to authenticated with check (user_id = auth.uid());

create policy "accept read" on public.alert_acceptances
for select to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.alerts a
    where a.id = alert_id and a.survivor_id = auth.uid())
);

create policy "recordings by survivor" on public.recordings
for all to authenticated
using (exists (select 1 from public.alerts a
  where a.id = alert_id and a.survivor_id = auth.uid()))
with check (exists (select 1 from public.alerts a
  where a.id = alert_id and a.survivor_id = auth.uid()));

-- 5. Realtime
alter publication supabase_realtime add table
  public.alerts, public.alert_acceptances, public.alert_locations;

-- 6. Private audio bucket
insert into storage.buckets (id, name, public)
values ('recordings', 'recordings', false) on conflict do nothing;

create policy "upload own audio" on storage.objects
for insert to authenticated
with check (bucket_id = 'recordings'
  and (storage.foldername(name))[1] = auth.uid()::text);

create policy "read own audio" on storage.objects
for select to authenticated
using (bucket_id = 'recordings'
  and (storage.foldername(name))[1] = auth.uid()::text);

-- 7. Dashboard numbers (counts only, no personal data)
create or replace function public.dashboard_stats() returns json
language sql security definer set search_path = public as $$
  select json_build_object(
    'total', (select count(*) from alerts),
    'active', (select count(*) from alerts where status in ('active','accepted')),
    'resolved', (select count(*) from alerts where status = 'resolved'),
    'accepted', (select count(distinct alert_id) from alert_acceptances)
  );
$$;
grant execute on function public.dashboard_stats() to authenticated;