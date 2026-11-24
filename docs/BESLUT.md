# Beslutslogg

Korta anteckningar om varför projektet ser ut som det gör. Nyast längst ner.

---

## 2026-11-24 – Stack: Vite + React + TypeScript + Tailwind, Supabase, Vercel

**Beslut:** Frontend som en ren SPA med Vite och React, backend helt i Supabase (Auth, Postgres, Edge Functions, Storage), hosting på Vercel.

**Varför:** Kravet var Supabase och att kunna vara live hos en första kund snabbt. All affärslogik som rör behörighet ligger i databasen (RLS), så frontenden behöver ingen egen server. Vite ger snabb utvecklingsloop, Vercel deployar automatiskt vid varje push.

**Alternativ:** Next.js – onödigt när det inte finns någon server-rendering att vinna på. Lovable – snabb start, men jag ville ha migrationer och RLS som kod i repot och full kontroll via Claude Code.

---

## 2026-11-24 – Schema och migrationer som kod

**Beslut:** Hela databasen definieras i `supabase/migrations/` i stället för att klickas fram i Supabase-dashboarden.

**Varför:** Granskningsbart i repot, reproducerbart (en ny miljö = kör migrationerna), och historiken visar hur modellen växt.

---

## 2026-11-24 – `applications`-tabell mellan kandidat och jobb

**Beslut:** Ett kanban-kort är en _ansökan_ (kandidat + jobb + steg), inte en kandidat.

**Varför:** I verkligheten söker samma person ofta flera tjänster hos samma kund. Med `job_id` direkt på kandidaten skulle man behöva skapa dubbletter av personen.

**Alternativ:** `job_id` + `stage` direkt på `candidates` – enklare, men fel modell redan vid första riktiga kund.

---

## 2026-11-24 – Multi-tenant via `company_id` på varje rad

**Beslut:** `jobs`, `candidates` och `applications` har alla en egen `company_id`, och `applications` har sammansatta foreign keys `(candidate_id, company_id)` och `(job_id, company_id)`.

**Varför:** RLS-policyn blir en enda enkel jämförelse per tabell (`company_id = my_company_id()`), utan joins. De sammansatta nycklarna gör det _omöjligt i databasen_ att koppla en kandidat från kund A till ett jobb hos kund B, även om frontenden skulle ha en bugg.

---

## 2026-11-24 – Behörighet i databasen (RLS), admin inbyggt från start

**Beslut:** Row Level Security på alla tabeller. Regeln är densamma överallt: `is_admin() or company_id = my_company_id()`.

**Varför:** "Admin kan göra allt åt kunden" blir då inte en separat funktion utan en del av grundregeln. Frontenden kan aldrig råka visa fel kunds data, eftersom databasen inte lämnar ut den.

**Detalj:** `is_admin()` och `my_company_id()` är `security definer`-funktioner. En policy på `profiles` som själv läser `profiles` ger annars oändlig rekursion.

---

## 2026-11-24 – Roller sätts bara via `app_metadata`

**Beslut:** När en användare skapas läser en trigger roll och företag från `app_metadata` och skapar profilen. Bara admin får ändra `profiles` via RLS.

**Varför:** `app_metadata` kan bara skrivas med service role-nyckeln (som bara finns i vår Edge Function), till skillnad från `user_metadata` som användaren själv kan ändra. En kund kan alltså inte göra sig själv till admin. Användare utan roll får ingen profil och därmed ingen åtkomst – säker default.

---

## 2026-11-24 – Kanban-steg som text med check-constraint

**Beslut:** `stage` är `text` med `check (stage in (...))`, nycklar på engelska (`new`, `contacted`, `interview`, `offer`, `hired`, `rejected`), visningsnamn på svenska i UI.

**Varför:** Lättare att ändra än en Postgres-enum, och översättning hålls i frontenden.

**Antagande:** Samma steg för alla kunder i första versionen. Anpassningsbara pipelines per kund är ett naturligt nästa steg.

---

## 2026-11-24 – Explicita `grant` i migrationen, region Stockholm

**Beslut:** Supabase-projektet skapades utan automatisk API-åtkomst till nya tabeller. I stället ger migrationen `authenticated` rättigheter på de fem tabellerna. Ingen åtkomst alls för `anon`. Automatisk RLS på nya tabeller är påslaget som skyddsnät.

**Varför:** Vem som når vilken tabell syns i koden i stället för att bero på en inställning i dashboarden. Projektet ligger i `eu-north-1` (Stockholm) så att kandidatdata stannar i Sverige.

---

## 2026-11-24 – Konton skapas via Edge Function `create-user`

**Beslut:** Admin skapar konton i appen. Anropet går till en Edge Function som kontrollerar att anroparen är admin och sedan skapar användaren med service role, med roll och företag i `app_metadata`. Ett kundkonto kan kopplas till en befintlig kund eller skapa en ny i samma steg.

**Varför:** Service role-nyckeln får aldrig finnas i webbläsaren. Öppen registrering passar inte heller, eftersom kunder läggs upp av oss.

**Antagande:** Admin sätter ett tillfälligt lösenord och lämnar över det. Inbjudan via e-post kräver egen SMTP och får vänta.

---

## 2026-11-24 – "Agera som kund" är ett val i UI:t, inte en ny session

**Beslut:** En admin väljer en kund och ser sedan appen precis som kunden gör, med en gul banner överst. Valet sparas i `sessionStorage` per flik. Admin loggas inte in som kunden.

**Varför:** RLS ger redan admin åtkomst till alla kunders data, så det enda som behövs är att filtrera på rätt `company_id`. Det som görs syns som admin i `created_by`, vilket är ärligare än att låna kundens konto.

---

## 2026-11-26 – Tailwind CSS, inte Sass

**Beslut:** Stilen byggs med Tailwind CSS v4 och designtokens i `src/index.css`. Sass används inte. Beslutet togs tillsammans med projektägaren efter en jämförelse.

**Varför:** Tailwind v4 har en egen kompilator och avråder från att kombineras med Sass. Det Sass hade gett (variabler, en källa för färger) ges av `@theme`-tokens. Inga råa färger finns i komponenterna, så utseendet och mörkt läge ändras på ett ställe.

**Alternativ:** Sass med CSS-moduler: fungerar, men hade krävt att alla komponenter skrevs om utan att ge något nytt.

---

## 2026-11-26 – GDPR i grunden

**Beslut:** Kunden är personuppgiftsansvarig för kandidaterna, Mini-ATS är personuppgiftsbiträde. Tjänsten har:

- **Integritetssida** (`/integritet`, kräver ingen inloggning) med ändamål, rättslig grund, lagring och rättigheter
- **Export** av all data om en kandidat som JSON (art. 15 och 20), skapad i webbläsaren
- **Lagringsminimering** (art. 5): kandidater utan aktivitet på 12 månader (`RETENTION_MONTHS`) markeras så att kunden kan ta bort dem
- **Inga tredjepartsanrop från webbläsaren:** typsnittet ligger i appens eget paket, inga cookies för spårning. Webbläsaren pratar bara med Supabase i Stockholm
- **Underbiträden:** Supabase (databas och inloggning, EU) och Vercel (levererar sidans kod, kan logga IP-adresser för drift)

**Antagande:** Integritetstexten är en mall för den första kunden och ska granskas av jurist. Automatisk radering valdes bort: att ta bort kandidater är ett beslut för kunden, så tjänsten flaggar i stället.

---

## 2026-11-26 – Processraden räknas i klienten

**Beslut:** Jobbsidan hämtar steget för varje ansökan (`applications(stage)`) och räknar per jobb i webbläsaren.

**Varför:** Enkelt och utan ny databasfunktion. För en första kund med tiotals jobb och några hundra kandidater är datamängden liten.

**När det ska ändras:** Vid tusentals ansökningar per kund. Då räknas stegen i databasen (en vy eller RPC grupperad på jobb och steg) så att bara antalen skickas.
