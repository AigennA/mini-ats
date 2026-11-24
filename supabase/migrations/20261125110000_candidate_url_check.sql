-- Andra skyddslagret mot farliga länkar: formuläret godtar bara http/https, men PostgREST
-- kan anropas direkt. Databasen avvisar därför allt annat (t.ex. javascript:).

alter table public.candidates
  add constraint candidates_linkedin_url_http
  check (linkedin_url is null or linkedin_url ~* '^https?://');
