-- 006: push notifications to nearby helpers.
-- When an alert starts, or its radius grows, notify available helpers inside the radius
-- (once per alert per helper). The database calls the app's /api/push route via pg_net;
-- that route signs and sends the web push.

create extension if not exists pg_net with schema extensions;

-- One row per phone/browser that allowed notifications.
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "delete own push subscriptions" on public.push_subscriptions;
create policy "delete own push subscriptions" on public.push_subscriptions
  for delete to authenticated using (user_id = auth.uid());
grant select, delete on public.push_subscriptions to authenticated;

-- Saves this phone for the signed-in user (a shared phone moves to whoever signed in last).
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language sql security definer set search_path = public as $$
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth;
$$;
revoke all on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- Who was already notified for an alert (no repeats as the radius grows).
create table if not exists public.alert_notifications (
  alert_id uuid not null references public.alerts(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  sent_at  timestamptz not null default now(),
  primary key (alert_id, user_id)
);
alter table public.alert_notifications enable row level security; -- no policies: server only

-- Where to send, and the shared secret. Not readable by app users.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.push_config (
  id     int primary key default 1 check (id = 1),
  url    text not null,
  secret text not null
);

create or replace function private.notify_nearby_helpers()
returns trigger language plpgsql security definer set search_path = public, private, extensions as $$
declare
  cfg private.push_config;
  subs jsonb;
  dist_m int;
begin
  if new.status <> 'active' or new.approx_lat is null or new.approx_lng is null then return new; end if;
  if coalesce((new.audience ->> 'community')::boolean, true) = false then return new; end if;
  select * into cfg from private.push_config where id = 1;
  if cfg is null then return new; end if;

  with nearby as (
    select p.id,
           6371000 * 2 * asin(sqrt(
             power(sin(radians(p.last_lat - new.approx_lat) / 2), 2) +
             cos(radians(new.approx_lat)) * cos(radians(p.last_lat)) *
             power(sin(radians(p.last_lng - new.approx_lng) / 2), 2))) as d
    from profiles p
    where p.available
      and p.id <> new.survivor_id
      and p.last_lat is not null and p.last_lng is not null
      and p.last_seen > now() - interval '6 hours'
      and not exists (select 1 from alert_notifications n where n.alert_id = new.id and n.user_id = p.id)
  ), targets as (
    select id, d from nearby where d <= coalesce(new.current_radius, 100)
  ), logged as (
    insert into alert_notifications (alert_id, user_id) select new.id, id from targets
    on conflict do nothing
    returning user_id
  )
  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), min(t.d)::int
    into subs, dist_m
  from logged l
  join targets t on t.id = l.user_id
  join push_subscriptions s on s.user_id = l.user_id;

  if subs is not null then
    perform net.http_post(
      url := cfg.url,
      body := jsonb_build_object(
        'subscriptions', subs,
        'title', 'DIMTS: someone near you needs help',
        'body', 'About ' || case when dist_m >= 1000 then round(dist_m / 1000.0, 1)::text || ' km' else dist_m::text || ' m' end
                || ' away · ' || coalesce(new.need, 'emergency') || '. Tap to respond.',
        'url', '/community'),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', cfg.secret),
      timeout_milliseconds := 5000);
  end if;
  return new;
end $$;
revoke all on function private.notify_nearby_helpers() from public, anon, authenticated;

drop trigger if exists alerts_notify_helpers on public.alerts;
create trigger alerts_notify_helpers
  after insert or update of current_radius, approx_lat, approx_lng, status on public.alerts
  for each row execute function private.notify_nearby_helpers();

-- Set once (not in git: holds the secret):
-- insert into private.push_config (url, secret) values ('https://<your-site>/api/push', '<PUSH_SECRET>')
--   on conflict (id) do update set url = excluded.url, secret = excluded.secret;
