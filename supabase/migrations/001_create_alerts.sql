
-- IPS: Emergency alerts

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),

  -- User who triggered the emergency
  survivor_id uuid not null references auth.users(id) on delete cascade,

  -- Current alert status
  status text not null default 'active'
    check (status in ('active', 'accepted', 'cancelled', 'resolved')),

  -- Approximate location only; never expose exact coordinates publicly
  approximate_location text,

  -- Server-generated timestamps
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancellation_deadline timestamptz not null
    default (now() + interval '10 seconds')
);

-- Enable Row Level Security
alter table public.alerts enable row level security;

-- Survivors can view their own alerts
create policy "Survivors can view own alerts"
on public.alerts
for select
to authenticated
using (auth.uid() = survivor_id);

-- Survivors can create their own alerts
create policy "Survivors can create own alerts"
on public.alerts
for insert
to authenticated
with check (auth.uid() = survivor_id);

-- Survivors can cancel their own alerts within 10 seconds
create policy "Survivors can cancel own alerts"
on public.alerts
for update
to authenticated
using (auth.uid() = survivor_id)
with check (
  auth.uid() = survivor_id
  and (
    status = 'active'
    or (
      status = 'cancelled'
      and cancelled_at <= cancellation_deadline
    )
  )
);
