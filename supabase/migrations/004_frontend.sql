-- Columns used by the DIMTS frontend. Safe to re-run.
alter table public.alerts add column if not exists need text default 'emergency';
alter table public.alerts add column if not exists region text default 'Addis Ababa';
alter table public.alerts add column if not exists audience jsonb default '{"police":true,"trusted":true,"community":true}';
alter table public.alerts add column if not exists standalone boolean not null default false;

alter table public.alert_acceptances add column if not exists helper_name text;
alter table public.alert_acceptances add column if not exists travel_mode text;
alter table public.alert_acceptances add column if not exists distance_m int;

alter table public.trusted_contacts add column if not exists relation text;

alter table public.services add column if not exists languages text[] not null default '{am,en}';
alter table public.services add column if not exists accessible boolean not null default false;
alter table public.services add column if not exists open_hour int;   -- null = open 24h
alter table public.services add column if not exists close_hour int;

-- Find-help is a public page
grant select on public.services to anon, authenticated;

-- Anonymised rows for the partner dashboard (partners only; no names, no locations)
create or replace function public.partner_rows()
returns table (region text, need text, created_at timestamptz, accepted boolean, minutes int)
language sql security definer set search_path = public as $$
  select coalesce(a.region, 'Addis Ababa'), coalesce(a.need, 'emergency'), a.created_at,
         exists (select 1 from alert_acceptances x where x.alert_id = a.id),
         (select greatest(1, ceil(extract(epoch from min(x.created_at) - a.created_at) / 60))::int
            from alert_acceptances x where x.alert_id = a.id)
  from alerts a
  where not a.standalone
    and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'partner')
  order by a.created_at desc
  limit 500;
$$;
revoke execute on function public.partner_rows() from public, anon;
grant execute on function public.partner_rows() to authenticated;

-- Find-help works before login too
drop policy if exists "services public read" on public.services;
create policy "services public read" on public.services for select to anon, authenticated using (true);
