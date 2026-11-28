-- Behörighetstester för databasen. Körs med `supabase test db` (i CI), aldrig mot produktion.
-- Testerna agerar som riktiga inloggade användare genom att byta roll och sätta JWT-claims.
-- Allt sker i en transaktion som rullas tillbaka.

begin;
create extension if not exists pgtap with schema extensions;

select plan(42);

-- Testdata (skapas som postgres) ---------------------------------------------------------------

insert into public.companies (id, name) values
  ('00000000-0000-0000-0000-00000000000a', 'Bolag A'),
  ('00000000-0000-0000-0000-00000000000b', 'Bolag B');

-- Triggern handle_new_user skapar profilerna utifrån app_metadata.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
  ('11111111-1111-1111-1111-11111111111a', 'kund-a@test.se',
   '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000a"}', '{"full_name":"Kund A"}'),
  ('11111111-1111-1111-1111-11111111111b', 'kund-b@test.se',
   '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000b"}', '{"full_name":"Kund B"}'),
  ('11111111-1111-1111-1111-1111111111ad', 'admin@test.se', '{"role":"admin"}', '{"full_name":"Ada Admin"}'),
  ('11111111-1111-1111-1111-11111111111c', 'utan-roll@test.se', '{}', '{}');

insert into public.jobs (id, company_id, title) values
  ('22222222-2222-2222-2222-22222222222a', '00000000-0000-0000-0000-00000000000a', 'Jobb A'),
  ('22222222-2222-2222-2222-22222222222b', '00000000-0000-0000-0000-00000000000b', 'Jobb B');

insert into public.candidates (id, company_id, full_name) values
  ('33333333-3333-3333-3333-33333333333a', '00000000-0000-0000-0000-00000000000a', 'Kandidat A'),
  ('33333333-3333-3333-3333-33333333333b', '00000000-0000-0000-0000-00000000000b', 'Kandidat B');

select is(
  (select role from public.profiles where id = '11111111-1111-1111-1111-11111111111a'),
  'customer', 'kundkonto får rollen customer från app_metadata');

select is(
  (select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-11111111111c'),
  0, 'användare utan roll får ingen profil');

-- Supabase Auth (auth.admin.createUser) skapar användaren först och skriver app_metadata
-- i ett andra steg. Profilen måste skapas även då.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
  ('11111111-1111-1111-1111-1111111111a3', 'tva-steg@test.se', '{"provider":"email"}', '{"full_name":"Två Steg"}');
update auth.users
  set raw_app_meta_data = raw_app_meta_data || '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000a"}'
  where id = '11111111-1111-1111-1111-1111111111a3';
select results_eq(
  $$select role, company_id::text, full_name from public.profiles where id = '11111111-1111-1111-1111-1111111111a3'$$,
  $$values ('customer'::text, '00000000-0000-0000-0000-00000000000a'::text, 'Två Steg'::text)$$,
  'profilen skapas när rollen sätts i ett andra steg, som Supabase Auth gör');

update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin","company_id":null}'
  where id = '11111111-1111-1111-1111-1111111111a3';
select results_eq(
  $$select role, company_id::text from public.profiles where id = '11111111-1111-1111-1111-1111111111a3'$$,
  $$values ('customer'::text, '00000000-0000-0000-0000-00000000000a'::text)$$,
  'en senare ändring av app_metadata kan inte göra en kund till admin');

delete from public.profiles where id = '11111111-1111-1111-1111-1111111111a3';
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"customer","note":"x"}'
  where id = '11111111-1111-1111-1111-1111111111a3';
select is((select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-1111111111a3'), 0,
  'en borttagen profil återskapas inte av en senare ändring');

insert into auth.users (id, email, raw_app_meta_data) values
  ('11111111-1111-1111-1111-1111111111a4', 'trasig@test.se', '{"provider":"email"}');
select lives_ok(
  $$update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"customer","company_id":"inte-ett-uuid"}'
    where id = '11111111-1111-1111-1111-1111111111a4'$$,
  'ogiltiga värden stoppar inte auth-skrivningen');
select is((select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-1111111111a4'), 0,
  'ogiltiga värden ger ingen profil');

-- Kund A: läsning ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;

select results_eq('select title from public.jobs', $$values ('Jobb A'::text)$$,
  'kund A ser bara sitt eget företags jobb');
select results_eq('select full_name from public.candidates', $$values ('Kandidat A'::text)$$,
  'kund A ser bara sitt eget företags kandidater');
select results_eq('select name from public.companies', $$values ('Bolag A'::text)$$,
  'kund A ser bara sitt eget företag');
select is((select count(*)::int from public.profiles), 1,
  'kund A ser bara sin egen profil');

-- Kund A: försök att skriva utanför sitt företag -------------------------------------------

select throws_ok(
  $$insert into public.jobs (company_id, title) values ('00000000-0000-0000-0000-00000000000b', 'Intrång')$$,
  '42501', null, 'kund A kan inte skapa jobb hos kund B');

select throws_ok(
  $$insert into public.applications (company_id, candidate_id, job_id) values
    ('00000000-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-33333333333a', '22222222-2222-2222-2222-22222222222b')$$,
  '23503', null, 'en kandidat kan inte kopplas till ett jobb hos en annan kund');

select throws_ok(
  $$update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-11111111111a'$$,
  '42501', null, 'kund A får inte ens försöka ändra roller (ingen skrivrätt på profiles)');

-- Dessa ska inte ge fel utan bara inte påverka något; kontrolleras som postgres nedan.
update public.jobs set title = 'Kapad' where id = '22222222-2222-2222-2222-22222222222b';
delete from public.candidates where id = '33333333-3333-3333-3333-33333333333b';

reset role;

select is((select title from public.jobs where id = '22222222-2222-2222-2222-22222222222b'), 'Jobb B',
  'kund A kan inte ändra kund B:s jobb');
select is((select count(*)::int from public.candidates where id = '33333333-3333-3333-3333-33333333333b'), 1,
  'kund A kan inte ta bort kund B:s kandidat');
select is((select role from public.profiles where id = '11111111-1111-1111-1111-11111111111a'), 'customer',
  'kund A kan inte göra sig själv till admin');

-- Aktivitetshistorik ----------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;

insert into public.candidates (id, company_id, full_name) values
  ('33333333-3333-3333-3333-3333333333a2', '00000000-0000-0000-0000-00000000000a', 'Ny Kandidat');

select results_eq(
  $$select type, actor_name from public.activities where candidate_id = '33333333-3333-3333-3333-3333333333a2'$$,
  $$values ('candidate_created'::text, 'Kund A'::text)$$,
  'en ny kandidat loggas med namnet på den som lade till den');

insert into public.applications (id, company_id, candidate_id, job_id) values
  ('44444444-4444-4444-4444-44444444444a', '00000000-0000-0000-0000-00000000000a',
   '33333333-3333-3333-3333-3333333333a2', '22222222-2222-2222-2222-22222222222a');
update public.applications set position = 5 where id = '44444444-4444-4444-4444-44444444444a';
update public.applications set stage = 'interview' where id = '44444444-4444-4444-4444-44444444444a';

select results_eq(
  $$select type, from_stage, to_stage from public.activities
    where candidate_id = '33333333-3333-3333-3333-3333333333a2' and type <> 'candidate_created'
    order by type$$,
  $$values ('application_created'::text, null::text, 'new'::text),
           ('stage_changed'::text, 'new'::text, 'interview'::text)$$,
  'koppling och stegbyte loggas, men inte flytt inom samma steg');

select throws_ok(
  $$insert into public.activities (company_id, candidate_id, type) values
    ('00000000-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-33333333333a', 'candidate_created')$$,
  '42501', null, 'historiken kan inte skrivas direkt av användare');

select throws_ok($$delete from public.activities$$, '42501', null,
  'historiken kan inte raderas av användare');

select throws_ok($$update public.activities set actor_name = 'Någon annan'$$, '42501', null,
  'historiken kan inte ändras av användare');

reset role;

-- Kund B ser inte kund A:s historik --------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111b","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*)::int from public.activities where company_id = '00000000-0000-0000-0000-00000000000a'),
  0, 'kund B ser inte kund A:s historik');

reset role;

-- Admin -------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-1111111111ad","role":"authenticated"}', true);
set local role authenticated;

select is((select count(*)::int from public.jobs), 2, 'admin ser alla kunders jobb');
select lives_ok(
  $$insert into public.jobs (company_id, title) values ('00000000-0000-0000-0000-00000000000b', 'Åt kund B')$$,
  'admin kan skapa jobb åt en kund');

reset role;

-- Utloggad ----------------------------------------------------------------------------------

set local role anon;
select throws_ok('select * from public.jobs', '42501', null, 'utloggade kommer inte åt tabellerna');
reset role;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;
select throws_ok('truncate public.candidates cascade', '42501', null,
  'inloggade kan inte tömma tabeller med TRUNCATE (går förbi RLS)');
select throws_ok(
  $$select public.revoke_user_sessions('11111111-1111-1111-1111-11111111111b')$$,
  '42501', null, 'inloggade kan inte logga ut andra användare');
select throws_ok(
  $$update public.candidates set linkedin_url = 'javascript:alert(1)' where id = '33333333-3333-3333-3333-33333333333a'$$,
  '23514', null, 'databasen avvisar länkar som inte är http eller https');
reset role;

-- Inloggad utan profil --------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111c","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.jobs), 0, 'inloggad användare utan profil ser ingenting');
reset role;

-- Flytta kort på tavlan -------------------------------------------------------------------

-- Tre kort i samma kolumn, alla med position 0 (som gamla rader).
insert into public.candidates (id, company_id, full_name) values
  ('33333333-3333-3333-3333-3333333333b1', '00000000-0000-0000-0000-00000000000a', 'Kort 1'),
  ('33333333-3333-3333-3333-3333333333b2', '00000000-0000-0000-0000-00000000000a', 'Kort 2'),
  ('33333333-3333-3333-3333-3333333333b3', '00000000-0000-0000-0000-00000000000a', 'Kort 3');
insert into public.applications (id, company_id, candidate_id, job_id, stage, position) values
  ('66666666-6666-6666-6666-6666666666b1', '00000000-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-3333333333b1', '22222222-2222-2222-2222-22222222222a', 'offer', 0),
  ('66666666-6666-6666-6666-6666666666b2', '00000000-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-3333333333b2', '22222222-2222-2222-2222-22222222222a', 'offer', 0),
  ('66666666-6666-6666-6666-6666666666b3', '00000000-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-3333333333b3', '22222222-2222-2222-2222-22222222222a', 'offer', 0);

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;

select lives_ok($$select public.move_application('66666666-6666-6666-6666-6666666666b3', 'offer', 0)$$,
  'kund A kan flytta sitt eget kort');
select results_eq(
  $$select candidate_id::text from public.applications where stage = 'offer' order by position$$,
  $$values ('33333333-3333-3333-3333-3333333333b3'::text), ('33333333-3333-3333-3333-3333333333b1'), ('33333333-3333-3333-3333-3333333333b2')$$,
  'flytt inom en kolumn fungerar även när alla positioner var lika');

select public.move_application('66666666-6666-6666-6666-6666666666b3', 'hired', 2147483647);
select is((select stage from public.applications where id = '66666666-6666-6666-6666-6666666666b3'), 'hired',
  'flytt till en annan kolumn byter steg');
select is(
  (select count(*)::int from public.activities
   where candidate_id = '33333333-3333-3333-3333-3333333333b3' and type = 'stage_changed'), 1,
  'stegbytet loggas exakt en gång trots omnumreringen');

select throws_ok(
  $$select public.move_application('66666666-6666-6666-6666-6666666666b1', 'påhittat', 0)$$,
  '23514', null, 'okänt steg avvisas');

reset role;

-- Kund B kan inte flytta kund A:s kort.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111b","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.move_application('66666666-6666-6666-6666-6666666666b1', 'hired', 0)$$,
  'P0002', null, 'kund B kan inte flytta kund A:s kort');
reset role;
select is((select stage from public.applications where id = '66666666-6666-6666-6666-6666666666b1'), 'offer',
  'kund A:s kort ligger kvar efter kund B:s försök');

set local role anon;
select throws_ok($$select public.move_application('66666666-6666-6666-6666-6666666666b1', 'hired', 0)$$,
  '42501', null, 'utloggade kan inte flytta kort');
reset role;

-- Lagringsminimering ----------------------------------------------------------------------

select has_trigger('public', 'candidates', 'candidates_touch_updated_at',
  'kandidatens senaste ändring sparas (underlag för lagringstiden)');

-- Realtid ---------------------------------------------------------------------------------

select is(
  (select count(*)::int from pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'applications'),
  1, 'ändringar i ansökningar skickas i realtid till tavlan');

-- Utloggning vid nytt lösenord (som service_role, likt Edge Functionen) -------------------

insert into auth.sessions (id, user_id) values
  ('55555555-5555-5555-5555-55555555555a', '11111111-1111-1111-1111-11111111111a');
set local role service_role;
select lives_ok($$select public.revoke_user_sessions('11111111-1111-1111-1111-11111111111a')$$,
  'service_role kan logga ut en användare');
reset role;
select is((select count(*)::int from auth.sessions where user_id = '11111111-1111-1111-1111-11111111111a'), 0,
  'användarens sessioner är borttagna');

select * from finish();
rollback;
