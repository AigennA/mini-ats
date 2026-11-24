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
