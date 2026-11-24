-- Projektet ger inte nya tabeller automatisk API-åtkomst, inte heller till service_role.
-- service_role går förbi RLS men behöver ändå tabellrättigheter. Edge Functions använder den.

grant select, insert, update, delete
  on public.companies, public.profiles, public.jobs, public.candidates, public.applications
  to service_role;
