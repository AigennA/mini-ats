-- Realtid för kanban-tavlan: ändringar i applications skickas till inloggade klienter.
-- Supabase Realtime kontrollerar RLS per prenumerant, så en kund får bara händelser
-- för sitt eget företags ansökningar.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'applications'
  ) then
    alter publication supabase_realtime add table public.applications;
  end if;
end;
$$;
