-- Rättigheter ska inte bero på projektinställningen "automatisk API-åtkomst för nya tabeller".
-- Lokalt är den på, i produktion av. Här tas allt bort som inte uttryckligen behövs, så att
-- databasen beter sig likadant överallt.

-- Utloggade når inga tabeller alls.
revoke all on all tables in schema public from anon;

-- TRUNCATE går förbi RLS, och REFERENCES/TRIGGER behövs inte av appen.
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- Historiken skrivs bara av triggers.
revoke insert, update, delete on public.activities from authenticated;

-- Nya tabeller får inga rättigheter automatiskt; varje migration ger det som behövs.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
-- Postgres ger PUBLIC (och därmed anon) EXECUTE på nya funktioner om inget annat sägs.
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
