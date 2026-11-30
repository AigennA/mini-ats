# Problemlogg

Verkliga problem som uppstod under bygget: vad som inte fungerade, varför, och hur det löstes.

---

## 2026-11-24 – `supabase db push` försökte nå en lokal databas

**Vad hände:** Efter `supabase link` misslyckades `supabase db push` med `ECONNREFUSED 127.0.0.1:54322`.

**Varför:** Den här versionen av Supabase CLI riktar sig som standard mot en lokal Docker-stack, även när projektet är länkat. Ingen Docker kördes.

**Lösning:** `supabase db push --remote`. Felmeddelandet pekade själv ut flaggan, så det handlade mest om att läsa det ordentligt i stället för att börja installera Docker.

---

## 2026-11-24 – "Bara admin får skapa konton" för en admin

**Vad hände:** Inloggad som admin, med `role = admin` i `profiles`, svarade Edge Function `create-user` ändå 403 "Bara admin får skapa konton".

**Varför:** Projektet skapades utan automatisk API-åtkomst till nya tabeller, och migrationen gav bara `authenticated` rättigheter. Edge Functionen läser profilen med `service_role`. Den rollen går förbi RLS, men behöver fortfarande vanliga tabellrättigheter. Läsningen misslyckades, profilen blev `null`, och koden tolkade det som "inte admin". Felet doldes alltså av att ett databasfel och ett behörighetsnej gav samma svar.

**Lösning:** Ny migration som ger `service_role` rättigheter på tabellerna. Funktionen skiljer nu på databasfel (500, loggas) och saknad behörighet (403), så att samma sak inte kan gömma sig igen.

**Lärdom:** "RLS-bypass" och "tabellrättighet" är två olika lager i Postgres. Att stänga av automatiska grants är säkrare, men då måste varje roll som ska nå tabellerna nämnas uttryckligen.

---

## 2026-11-25 – Databastesterna hittade rättigheter som bara berodde på en inställning

**Vad hände:** De första RLS-testerna (pgTAP) mot en lokal Supabase gav fyra fel. Utloggade kunde läsa `jobs`, och inloggade kunde köra `DELETE`/`UPDATE` mot `activities` utan fel.

**Varför:** Lokala Supabase ger nya tabeller rättigheter automatiskt, produktionsprojektet gör det inte. Våra migrationer förutsatte produktionens inställning. Säkerheten berodde alltså på en kryssruta i dashboarden. Bland de automatiska rättigheterna fanns `TRUNCATE`, som går förbi RLS helt och hade kunnat tömma en hel tabell för alla kunder.

**Lösning:** Migrationen `lock_down_grants` tar uttryckligen bort allt som inte behövs (`anon` får ingenting, `TRUNCATE` tas bort, historiken är skrivskyddad) och stänger av automatiska rättigheter för framtida tabeller. Lokala inställningen ändrades också så att den matchar produktion. Ett av de fyra felen var ett fel i själva testet, som räknade med kund B:s egen historik.

**Lärdom:** Testa behörigheter mot en riktig databas, inte bara genom att läsa policies. Och låt aldrig säkerhet bero på en inställning som inte finns i koden.

---

## 2026-11-25 – Kundkonton fick ingen profil och kunde inte logga in

**Vad hände:** En kund som skapats via adminsidan kunde inte använda appen och syntes inte i användarlistan, trots att företaget hade skapats.

**Varför:** Triggern `handle_new_user` skapade profilen vid `INSERT` på `auth.users` om `app_metadata` innehöll en roll. Men `auth.admin.createUser` skapar användaren först och skriver `app_metadata` i ett andra steg (`UPDATE`). Vid `INSERT` fanns alltså ingen roll, och ingen profil skapades. Admin-kontot märkte inget, eftersom dess profil hade lagts in manuellt med SQL. Databastesterna missade felet eftersom de skapade användaren med rollen direkt, i ett steg.

**Lösning:** Triggern körs nu även när `app_metadata` uppdateras. Den skapar profilen bara om den saknas, så en senare uppdatering kan inte ändra behörighet. Migrationen skapade också profiler för användare som redan drabbats. Ett nytt test efterliknar hur Supabase Auth faktiskt gör (två steg). Det testet var rött innan rättningen.

**Lärdom:** Tester ska efterlikna hur tjänsten verkligen beter sig, inte hur man tror att den beter sig. Och "kan inte logga in" ska undersökas i datan direkt, inte gissas.

---

---

## 2026-11-28 – En admin kunde ändra roller och radera företag via API:t

**Vad hände:** Inför leveransen, när fler personer får admin-konton, skrev vi databastester för vad en admin _inte_ ska kunna göra. Testerna var röda: en admin kunde, direkt via Supabase-API:t och utan gränssnittet, ändra en annan admins roll, ta bort dess profil och radera ett helt företag med all kunddata.

**Varför:** Policyerna "admin skriver" på `profiles` och `companies` gav admins full skrivrätt. Gränssnittet hade inga sådana knappar, så felet syntes inte vid vanlig användning.

**Lösning:** Migrationen `protect_roles` tar bort skrivrätten på de två tabellerna för alla inloggade. Konton skapas som förut av Edge Functionen `create-user` med service role. Roller och radering sköts bara av projektets ägare. Tio nya pgTAP-tester gick från rött till grönt. Före ändringen togs en säkerhetskopia av all data.

**Lärdom:** Testa även vad en roll _inte_ ska kunna göra, och behandla API:t som det verkliga gränssnittet.

---

## 2026-11-28 – Dold skärmläsartext gjorde sidan bredare

**Vad hände:** Efter att CV-märket lades till på tavlan fick sidan en extra vågrät rullningslist, även när tavlan själv fick plats. På mobil syntes den längst ned.

**Varför:** Märket har en dold text för skärmläsare ("Har CV"). Den döljs med `position: absolute` (Tailwinds `sr-only`). Eftersom kortet inte var positionerat räknades texten mot hela sidan i stället för tavlans scrollyta, och korten längst till höger gjorde sidan bredare. Det syntes inte i testerna, som inte räknar ut layout.

**Lösning:** Korten är nu `relative`, så att den dolda texten stannar inne i tavlan. Hittades och verifierades genom att mäta sidans bredd i webbläsaren på 360–1536 px.

**Lärdom:** Layoutfel måste kontrolleras i en riktig webbläsare på flera bredder; enhetstester ser dem inte.

---

## 2026-11-30 – Ett tomt formulär för ny kandidat låg kvar bakom panelen

**Vad hände:** Efter leveransen fick vi återkoppling: när man öppnar en kandidat direkt efter att ha skapat den kan en tom panel "Ny kandidat" ligga kvar bakom. Den syntes när kandidatpanelen stängdes.

**Varför:** Formuläret och panelen styrs av adressen (`?new=1` och `?candidate=<id>`). Efter att kandidaten sparats stängdes formuläret, listan laddades om (`await`) och sedan öppnades kandidaten. React Routers `setSearchParams` med en funktion utgår från adressen vid den rendering då funktionen skapades, inte från den aktuella. Den andra ändringen byggde därför på den gamla adressen och lade tillbaka `?new=1`, nu med ett tömt formulär. Testerna kontrollerade att kandidaten öppnades, men inte att formuläret var borta.

**Lösning:** Formuläret stängs och kandidaten öppnas i en och samma adressändring. Ett nytt test återskapade felet (rött) innan rättningen och kontrollerar nu att varken formuläret eller `new=1` finns kvar.

**Lärdom:** Två adressändringar i samma flöde, särskilt efter en `await`, kan skriva över varandra. Gör dem i ett anrop, och testa även det som ska försvinna.
