-- Skydd för roller, admins och företag (beslut 2026-11-28, docs/BESLUT.md).
--
-- Appen läser bara profiles och companies. Allt som skriver går via Edge Functionen
-- create-user med service role (som inte omfattas av rättigheterna nedan). Därför tas
-- skrivrätten bort för inloggade, även admins: ingen kan via API:t ändra roller, ta bort
-- en annan admins profil eller ta bort ett företag med all dess kunddata. Sådant görs
-- bara av projektets ägare i Supabase.

revoke insert, update, delete on public.profiles  from authenticated;
revoke insert, update, delete on public.companies from authenticated;

-- Policyerna för skrivning gör ingen nytta utan rättigheter; ta bort dem så att avsikten syns.
drop policy if exists "profiles: admin skriver" on public.profiles;
drop policy if exists "companies: admin skriver" on public.companies;
