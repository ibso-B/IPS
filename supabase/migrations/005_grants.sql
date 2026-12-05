-- Table permissions for signed-in users. Row Level Security policies still limit WHICH rows.
-- (This project had no default grants, so inserts failed with "permission denied for table ...".)
grant select, insert, update on public.alerts to authenticated;
grant select, insert, delete on public.alert_locations to authenticated;
grant usage on sequence public.alert_locations_id_seq to authenticated;
grant select, insert on public.alert_acceptances to authenticated;
grant select, insert on public.recordings to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trusted_contacts to authenticated;
grant select on public.services to anon, authenticated;

-- TRUNCATE ignores Row Level Security; the app never needs it.
revoke truncate on all tables in schema public from anon, authenticated;
