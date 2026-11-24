-- Rättning: Supabase Auth (auth.admin.createUser) skapar användaren utan roll och skriver
-- app_metadata i ett andra steg (UPDATE). Triggern körde bara vid INSERT och såg då ingen
-- roll, så kundkonton fick aldrig någon profil och kunde inte använda appen.
--
-- Regler:
-- * Profilen skapas bara när en roll sätts för första gången (vid INSERT, eller vid den
--   UPDATE där rollen tillkommer). Senare ändringar av app_metadata gör ingenting, så en
--   borttagen profil kommer inte tillbaka och behörighet kan inte ändras den vägen.
-- * En befintlig profil ändras aldrig härifrån.
-- * Ogiltiga värden (okänd roll, trasigt eller borttaget företag) ger ingen profil och en
--   varning i loggen, men stoppar aldrig själva auth-skrivningen.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := new.raw_app_meta_data ->> 'role';
  v_company text := nullif(new.raw_app_meta_data ->> 'company_id', '');
begin
  if v_role is null then
    return new;
  end if;

  begin
    insert into public.profiles (id, role, company_id, full_name, email)
    values (new.id, v_role, v_company::uuid, new.raw_user_meta_data ->> 'full_name', new.email)
    on conflict (id) do nothing;
  exception
    when check_violation or foreign_key_violation or not_null_violation or invalid_text_representation then
      raise warning 'Ingen profil skapad för användare %: %', new.id, sqlerrm;
  end;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_role_assigned
  after update of raw_app_meta_data on auth.users
  for each row
  when (
    new.raw_app_meta_data ->> 'role' is not null
    and (old.raw_app_meta_data ->> 'role') is null
  )
  execute function public.handle_new_user();

-- Skapa profiler för de konton som redan drabbats: har en giltig roll, saknar profil,
-- och (för kunder) pekar på ett företag som finns.
insert into public.profiles (id, role, company_id, full_name, email)
select
  u.id,
  u.raw_app_meta_data ->> 'role',
  c.id,
  u.raw_user_meta_data ->> 'full_name',
  u.email
from auth.users u
left join public.companies c on c.id::text = u.raw_app_meta_data ->> 'company_id'
where not exists (select 1 from public.profiles p where p.id = u.id)
  and (
    (u.raw_app_meta_data ->> 'role' = 'customer' and c.id is not null)
    or (u.raw_app_meta_data ->> 'role' = 'admin' and coalesce(u.raw_app_meta_data ->> 'company_id', '') = '')
  )
on conflict (id) do nothing;
