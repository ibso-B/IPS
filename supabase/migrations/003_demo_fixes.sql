-- Run once in the Supabase SQL Editor. Safe to re-run.
-- Makes the database match the app code (alerts use survivor_id + status 'resolved').

-- Columns the app relies on
alter table public.alerts add column if not exists case_code text;
alter table public.alerts add column if not exists approx_lat double precision;
alter table public.alerts add column if not exists approx_lng double precision;
alter table public.alerts add column if not exists current_radius int not null default 100;
alter table public.alerts add column if not exists resolved_at timestamptz;
alter table public.trusted_contacts add column if not exists created_at timestamptz not null default now();

-- Survivor can update (grow radius / resolve) own alerts
drop policy if exists "Survivors can cancel own alerts" on public.alerts;
drop policy if exists "Survivors can update own alerts" on public.alerts;
create policy "Survivors can update own alerts" on public.alerts
for update to authenticated
using (auth.uid() = survivor_id)
with check (auth.uid() = survivor_id);

-- Survivor can delete their own location trail after the case closes
drop policy if exists "location delete by survivor" on public.alert_locations;
create policy "location delete by survivor" on public.alert_locations
for delete to authenticated
using (exists (select 1 from public.alerts a
  where a.id = alert_id and a.survivor_id = auth.uid()));

-- Profile row is created automatically on sign-up (works even if email confirmation is on)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Dashboard numbers (counts only) + who is a partner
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

-- Sample services (Addis Ababa). Replace/extend with real ones from Google Maps.
insert into public.services (name, type, lat, lng, woreda, phone)
select * from (values
  ('Bole Police Station', 'police', 8.9963, 38.7869, 'Bole', '991'),
  ('Arada Police Station', 'police', 9.0353, 38.7506, 'Arada', '991'),
  ('Black Lion (Tikur Anbessa) Hospital', 'medical', 9.0207, 38.7470, 'Lideta', '907'),
  ('St. Paul''s Hospital', 'medical', 9.0496, 38.7272, 'Gulele', '907'),
  ('Ethiopian Women Lawyers Association', 'legal', 9.0105, 38.7613, 'Kirkos', '0115505076'),
  ('Free Legal Aid Center (AAU)', 'legal', 9.0436, 38.7613, 'Arada', '0111239800'),
  ('AWSAD Safe House', 'shelter', 9.0115, 38.7890, 'Bole', '6388'),
  ('Women''s Rehabilitation Shelter', 'shelter', 8.9806, 38.7578, 'Nifas Silk', '6388')
) as v(name, type, lat, lng, woreda, phone)
where not exists (select 1 from public.services);

-- Applied to the live DB: rules the demo needs on top of the own-only policies
drop policy if exists "alerts read active" on public.alerts;
create policy "alerts read active" on public.alerts
  for select to authenticated using (status = 'active');

drop policy if exists "acceptances read by survivor" on public.alert_acceptances;
create policy "acceptances read by survivor" on public.alert_acceptances
  for select to authenticated
  using (exists (select 1 from public.alerts a
                 where a.id = alert_acceptances.alert_id and a.survivor_id = auth.uid()));

drop policy if exists "locations read by acceptor" on public.alert_locations;
create policy "locations read by acceptor" on public.alert_locations
  for select to authenticated
  using (exists (select 1 from public.alert_acceptances x
                 where x.alert_id = alert_locations.alert_id and x.user_id = auth.uid()));
