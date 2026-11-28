-- Skydd för roller, admins och företag (beslut 2026-11-28). Inloggade användare, även admins,
-- får bara läsa profiles och companies. Konton och företag skapas av Edge Functionen
-- create-user (service role); roller ändras och admins tas bort bara av projektets ägare.

begin;
create extension if not exists pgtap with schema extensions;

select plan(10);

insert into public.companies (id, name) values
  ('00000000-0000-0000-0000-00000000000a', 'Bolag A');

insert into auth.users (id, email, raw_app_meta_data) values
  ('11111111-1111-1111-1111-11111111111a', 'kund-a@test.se',
   '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000a"}'),
  ('11111111-1111-1111-1111-1111111111ad', 'agare@test.se', '{"role":"admin"}'),
  ('11111111-1111-1111-1111-1111111111ae', 'annan-admin@test.se', '{"role":"admin"}');

-- En admin (inte ägaren) försöker ta över eller ta bort ägarens konto ---------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-1111111111ae","role":"authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$update public.profiles set role = 'customer' where id = '11111111-1111-1111-1111-1111111111ad'$$,
  '42501', null, 'en admin kan inte ändra en annan admins roll');

select throws_ok(
  $$delete from public.profiles where id = '11111111-1111-1111-1111-1111111111ad'$$,
  '42501', null, 'en admin kan inte ta bort en annan admins profil');

select throws_ok(
  $$update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-11111111111a'$$,
  '42501', null, 'en admin kan inte göra en kund till admin utanför create-user');

select throws_ok(
  $$delete from public.companies where id = '00000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'en admin kan inte ta bort ett företag (och därmed all kunddata)');

select throws_ok(
  $$update public.companies set name = 'Kapat' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'en admin kan inte byta namn på ett företag direkt i databasen');

select throws_ok(
  $$insert into public.companies (name) values ('Smygbolag')$$,
  '42501', null, 'företag skapas bara via create-user');

-- Läsning fungerar som förut ----------------------------------------------------------------

select is(
  (select count(*)::int from public.profiles), 3, 'admin ser fortfarande alla profiler');

select is(
  (select count(*)::int from public.companies), 1, 'admin ser fortfarande alla företag');

-- Edge Functionen create-user (service role) kan fortfarande skapa företag -----------------

reset role;
set local role service_role;
select lives_ok(
  $$insert into public.companies (id, name) values ('00000000-0000-0000-0000-00000000000c', 'Nytt bolag')$$,
  'service role (create-user) kan skapa företag');

reset role;
select is(
  (select role from public.profiles where id = '11111111-1111-1111-1111-1111111111ad'),
  'admin', 'ägarens konto är orört');

select * from finish();
rollback;
