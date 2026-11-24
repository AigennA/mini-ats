-- Loggar ut en användare överallt genom att ta bort alla sessioner (refresh tokens följer med
-- via foreign key). Används av set-password så att ett nytt lösenord också stänger ute den som
-- redan var inloggad. Bara service_role (Edge Functions) får anropa den.

create or replace function public.revoke_user_sessions(target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = target;
$$;

revoke execute on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;
