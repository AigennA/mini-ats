-- Rättning: Supabase Auth (auth.admin.createUser) skapar användaren utan roll och skriver
-- app_metadata i ett andra steg (UPDATE). Triggern körde bara vid INSERT och såg då ingen
-- roll, så kundkonton fick aldrig någon profil och kunde inte använda appen.
--
-- Nu skapas profilen både vid INSERT och när app_metadata uppdateras. En befintlig profil
-- ändras inte (roll och företag byts bara av admin via profiles), så en senare
-- uppdatering av app_metadata kan inte användas för att ändra behörighet.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_app_meta_data ? 'role' then
    insert into public.profiles (id, role, company_id, full_name, email)
    values (
      new.id,
      new.raw_app_meta_data ->> 'role',
      nullif(new.raw_app_meta_data ->> 'company_id', '')::uuid,
      new.raw_user_meta_data ->> 'full_name',
      new.email
    )
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_app_metadata_updated
  after update of raw_app_meta_data on auth.users
  for each row
  when (new.raw_app_meta_data ? 'role' and old.raw_app_meta_data is distinct from new.raw_app_meta_data)
  execute function public.handle_new_user();

-- Skapa profiler för användare som redan drabbats.
insert into public.profiles (id, role, company_id, full_name, email)
select
  u.id,
  u.raw_app_meta_data ->> 'role',
  nullif(u.raw_app_meta_data ->> 'company_id', '')::uuid,
  u.raw_user_meta_data ->> 'full_name',
  u.email
from auth.users u
where u.raw_app_meta_data ? 'role'
  and not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;
