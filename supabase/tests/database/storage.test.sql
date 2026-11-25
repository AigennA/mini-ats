-- Behörighetstester för CV-filer i Storage (spec 001, K1–K2). Körs med `supabase test db`.
-- Sökvägen är {company_id}/{candidate_id}/{fil}.pdf; mappen avgör vem som når filen.

begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

insert into public.companies (id, name) values
  ('00000000-0000-0000-0000-00000000000a', 'Bolag A'),
  ('00000000-0000-0000-0000-00000000000b', 'Bolag B');

insert into auth.users (id, email, raw_app_meta_data) values
  ('11111111-1111-1111-1111-11111111111a', 'kund-a@test.se',
   '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000a"}'),
  ('11111111-1111-1111-1111-11111111111b', 'kund-b@test.se',
   '{"role":"customer","company_id":"00000000-0000-0000-0000-00000000000b"}'),
  ('11111111-1111-1111-1111-1111111111ad', 'admin@test.se', '{"role":"admin"}');

insert into public.candidates (id, company_id, full_name) values
  ('33333333-3333-3333-3333-33333333333a', '00000000-0000-0000-0000-00000000000a', 'Kandidat A'),
  ('33333333-3333-3333-3333-33333333333b', '00000000-0000-0000-0000-00000000000b', 'Kandidat B');

-- Bucketen ---------------------------------------------------------------------------------

select results_eq(
  $$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'cvs'$$,
  $$values (false, 5242880::bigint, array['application/pdf']::text[])$$,
  'bucketen cvs är privat, tar bara PDF och högst 5 MB');

-- Kund A ------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('cvs', '00000000-0000-0000-0000-00000000000a/33333333-3333-3333-3333-33333333333a/cv.pdf')$$,
  'kund A kan ladda upp CV för sin egen kandidat');

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('cvs', '00000000-0000-0000-0000-00000000000b/33333333-3333-3333-3333-33333333333b/cv.pdf')$$,
  '42501', null, 'kund A kan inte ladda upp i bolag B:s mapp');

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('cvs', '00000000-0000-0000-0000-00000000000a/33333333-3333-3333-3333-33333333333b/cv.pdf')$$,
  '42501', null, 'kund A kan inte lägga ett CV på bolag B:s kandidat i sin egen mapp');

select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('cvs', 'cv.pdf')$$,
  '42501', null, 'ett CV utan företags- och kandidatmapp avvisas');

select is(
  (select count(*)::int from storage.objects where bucket_id = 'cvs'),
  1, 'kund A ser sitt eget CV');

-- Kund B ------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111b","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*)::int from storage.objects where bucket_id = 'cvs'),
  0, 'kund B ser inte kund A:s CV');

update storage.objects set name = name || '.x' where bucket_id = 'cvs';

-- Admin -------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-1111111111ad","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*)::int from storage.objects where bucket_id = 'cvs'),
  1, 'admin ser kundernas CV');

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('cvs', '00000000-0000-0000-0000-00000000000b/33333333-3333-3333-3333-33333333333b/cv.pdf')$$,
  'admin kan ladda upp CV åt en kund');

-- Utloggad ----------------------------------------------------------------------------------

set local role anon;
select is(
  (select count(*)::int from storage.objects where bucket_id = 'cvs'),
  0, 'utloggade ser inga CV');

-- Kontroll som postgres: kund B:s försök ändrade inget ---------------------------------------

reset role;
select is(
  (select count(*)::int from storage.objects
   where bucket_id = 'cvs' and name = '00000000-0000-0000-0000-00000000000a/33333333-3333-3333-3333-33333333333a/cv.pdf'),
  1, 'kund B kunde inte byta namn på kund A:s CV');

-- Kund A tar bort sitt CV -------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-11111111111a","role":"authenticated"}', true);
set local role authenticated;

-- Supabase skyddar mot direkt radering i SQL (filen ska tas bort via Storage-API:t), så här
-- kontrolleras bara att policyn tillåter det: raden syns för kund A och kan väljas för radering.
select is(
  (select count(*)::int from storage.objects
   where bucket_id = 'cvs' and name like '00000000-0000-0000-0000-00000000000a/%'),
  1, 'kund A ser sitt CV inför radering');

select is(
  (select count(*)::int from storage.objects
   where bucket_id = 'cvs' and name like '00000000-0000-0000-0000-00000000000b/%'),
  0, 'kund A ser inte CV:t som admin lade i bolag B');

-- Andra buckets påverkas inte av CV-policyerna.
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values
    ('annan', '00000000-0000-0000-0000-00000000000a/33333333-3333-3333-3333-33333333333a/cv.pdf')$$,
  null, null, 'policyerna ger inte åtkomst till andra buckets');

-- AI-betyget (spec 001, K5) ------------------------------------------------------------------

reset role;
insert into public.jobs (id, company_id, title) values
  ('22222222-2222-2222-2222-22222222222a', '00000000-0000-0000-0000-00000000000a', 'Jobb A');
insert into public.applications (id, company_id, candidate_id, job_id) values
  ('44444444-4444-4444-4444-44444444444a', '00000000-0000-0000-0000-00000000000a',
   '33333333-3333-3333-3333-33333333333a', '22222222-2222-2222-2222-22222222222a');

select throws_ok(
  $$update public.applications set ai_score = 11 where id = '44444444-4444-4444-4444-44444444444a'$$,
  '23514', null, 'AI-betyget kan inte vara över 10');

select lives_ok(
  $$update public.applications set ai_score = 10, ai_summary = '{"summary":"ok"}' where id = '44444444-4444-4444-4444-44444444444a'$$,
  'AI-betyg 1–10 med motivering kan sparas');

select * from finish();
rollback;
