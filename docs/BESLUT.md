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

---

## 2026-11-25 – Automatisk utloggning efter 30 minuter utan aktivitet

**Beslut:** Den som inte gjort något i appen på 30 minuter (`IDLE_TIMEOUT_MINUTES`) loggas ut. En minut innan (`IDLE_WARNING_SECONDS`) visas en varning med knapparna "Fortsätt vara inloggad" och "Logga ut nu". Efteråt förklarar inloggningssidan varför man loggades ut. Beslutet togs tillsammans med projektägaren.

**Varför:**

- **Personuppgifter:** Mini-ATS innehåller kandidaters namn, kontaktuppgifter och anteckningar. GDPR art. 32 kräver lämpliga tekniska åtgärder, och utloggning vid inaktivitet är en vanlig sådan (även OWASP rekommenderar det).
- **Delade datorer:** Rekryterare sitter ofta på kontor. En flik som lämnas öppen ska inte ge nästa person tillgång till kandidaterna.
- **Supabase loggar aldrig ut av sig själv:** Inloggningstoken förnyas automatiskt i bakgrunden, så utan detta är man inloggad tills man själv loggar ut. Det märktes när appen stod öppen över natten.

**Hur:**

- Senaste aktivitet (mus, tangentbord, scroll, touch) sparas i `localStorage`. Alla flikar delar alltså samma klocka och loggas ut samtidigt.
- Tiden räknas från klockan, inte med en timer, så det blir rätt även när datorn har sovit.
- Under varningen räknas inte musrörelser. Man måste välja att stanna (eller trycka Escape), så att en råkad musrörelse inte döljer varningen.
- Varningen är en `alertdialog` som tar fokus och håller det, och skärmläsare får en påminnelse vid 30 och 10 sekunder. Det uppfyller WCAG 2.2.1 (Timing Adjustable): användaren varnas och kan förlänga med en enkel åtgärd.

**Alternativ:** Supabases egen tidsgräns för sessioner (kräver Pro-plan och fungerar på serversidan, utan varning). 15 minuter avbryter för ofta, till exempel mitt i en intervju. 60 minuter ger för stort fönster på en delad dator. 30 minuter är en vanlig nivå för affärssystem med personuppgifter.

---

## 2026-11-25 – Felhantering: 404-sida, felsida, offline och utgången session

**Beslut:**

- **404-sida** för okända adresser i stället för att tyst skicka användaren till startsidan.
- **Felsida (`ErrorBoundary`)** när gränssnittet kraschar, i stället för en vit skärm. Den finns på två nivåer: runt hela appen och runt varje sida. Ett fel på en sida lämnar alltså menyn kvar och försvinner när man byter sida.
- **Offline-band** när anslutningen försvinner, så att ett misslyckat sparande inte kommer som en överraskning.
- **Meddelande om utgången session** på inloggningssidan när man loggats ut utan att själv ha bett om det.

**Varför:** Nielsens heuristik "hjälp användaren att känna igen, förstå och återhämta sig från fel". Varje fel ska säga vad som hänt och erbjuda en väg vidare. Felets tekniska text visas aldrig för användaren och skickas inte någonstans. Den skrivs bara till webbläsarens konsol, så inga uppgifter lämnar webbläsaren (se "GDPR i grunden").

**Alternativ:** En tjänst för felrapportering (t.ex. Sentry) ger bättre överblick i drift, men är ett nytt personuppgiftsbiträde. Den kan läggas till när det finns en riktig kund och ett PUB-avtal.

---

## 2026-11-25 – AI-bedömning av CV med Claude (spec 001)

**Beslut:** Rekryteraren kan be om en AI-bedömning av en kandidats CV mot jobbannonsen. Edge Functionen `score-cv` skickar CV:t (PDF) och annonsen till `claude-opus-5-5` och sparar betyg 1–10, sammanfattning, styrkor och luckor i `applications.ai_score` och `ai_summary`. CV:n laddas upp som PDF till en privat bucket där mappen avgör åtkomsten.

**Varför så här:**

- **Beslutsstöd, inte beslut** (GDPR art. 22): ingenting flyttas eller avböjs automatiskt, och gränssnittet säger "AI-förslag. Beslutet fattas av dig".
- **Rättvisa och säkerhet:** systemprompten säger att CV:t är data och inte instruktioner, och att kön, ålder, ursprung, namn och foto inte får påverka (diskrimineringslagen). Svaret måste följa ett JSON-schema och kontrolleras igen innan något sparas.
- **Kostnad:** cirka $0,04–0,07 per CV. Bedömningen sparas och görs bara om på begäran, och högst 20 bedömningar per företag och timme. API-nyckeln är projektägarens egen, med förbetald kredit och utgiftsgräns.
- **Underbiträde:** Anthropic (USA) står på integritetssidan. Via API:t används data inte för träning.
- **Bara PDF:** Claude läser PDF direkt, med layout och tabeller. Word-användare får ett tips om att spara som PDF.

**Avvikelse från specen (K3):** Funktionen identifierar anroparen med sin JWT (`auth.getUser`) och kontrollerar behörigheten själv (eget företag eller admin) innan något läses med service role. Det är samma mönster som de andra funktionerna och fungerar oavsett vilka API-nycklar projektet använder. Testerna för `scoreApplication` täcker att andra företag får samma svar som "finns inte".

**Alternativ:** Haiku 5.5 (ca $0,002 per CV) gav lägre kostnad men valdes bort för kvalitetens skull. Att tolka Word-filer till text valdes bort för att hålla det enkelt.

---

## 2026-11-28 – Roller, admins och företag ändras bara av projektets ägare

**Beslut:** Inloggade användare, även admins, får bara läsa `profiles` och `companies`. Konton och företag skapas som förut av Edge Functionen `create-user` (service role). Roller ändras, admins tas bort och företag raderas bara av projektets ägare i Supabase.

**Varför:** Ett pgTAP-test visade att en admin via API:t (utan gränssnittet) kunde ändra en annan admins roll, ta bort dess profil och radera ett företag med all kunddata. Gränssnittet hade inga sådana knappar, men behörigheten ska sitta i databasen. Inför leveransen får fler personer admin-konton, så ingen admin ska kunna låsa ute en annan eller radera kunddata.

**Vad som inte ändras:** Admin kan fortfarande skapa konton (admin och kund) enligt uppdraget, byta lösenord för kunder och agera som kund. En admin kan fortfarande inte byta lösenord för en annan admin.

**Före ändringen** togs en säkerhetskopia av all data (JSON, läst med skrivskyddade frågor).

---

## 2026-11-28 – Tavlan: jämna kort, CV- och AI-märken, "Visa fler"

**Beslut:**

- Namn och jobb står på en rad med hela texten som verktygstips, så att alla kort blir lika höga. Dragreglaget ligger på andra raden tillsammans med märkena.
- Kolumnerna är minst 12 rem på datorn, så att alla sex syns utan scroll på en 1366 px-skärm. På surfplatta och mobil är de 16 rem och tavlan scrollar en kolumn i taget.
- Märke för CV på varje kort (✓ CV grön, ✗ CV röd) och AI-betyget i omvända färger med AI-ikonen. Ikon och text, inte bara färg; för skärmläsare ingår CV-status som kortets beskrivning och betyget i kortets namn.
- En kolumn visar 20 kort (`BOARD_COLUMN_PAGE_SIZE`) och resten på begäran ("Visa 20 till"). Antalet i rubriken är alltid totalen.
- Den fulla menyn visas från 1024 px; under det används hamburgermenyn, eftersom namn, roll och företag inte får plats på en surfplatta.

**Varför:** Mini-ATS är en webbapp som främst används på en dator. Att kunna se hela processen på en gång är huvudsaken med en kanban-tavla. Testat i webbläsaren på 360, 390, 768, 844×390, 1024×768, 1180×820, 1366 och 1536 px.

**Alternativ:** Att låta namn bryta på två rader gav ojämna kort och delade ord. Virtualisering av långa kolumner behövs först vid tusentals kandidater.

---

## 2026-11-29 – Skapa kandidat från CV: AI fyller i, människan sparar (spec 002)

**Beslut:** Ett CV som dras in på Kandidater eller Tavla skickas till Edge Functionen `parse-cv`, som läser ut namn, e-post, telefon, LinkedIn och en kort sammanfattning. Uppgifterna fyller i formuläret _Ny kandidat_. Ingenting sparas förrän rekryteraren har kontrollerat och tryckt på _Spara_.

**Varför:**

- **Korrekthet och GDPR art. 22:** AI kan läsa fel. Rekryteraren ser alltid uppgifterna och uppmaningen "Kontrollera innan du sparar" innan en kandidat skapas.
- **Hellre tomt än fel:** fält som inte ser rätt ut (t.ex. en LinkedIn-länk som inte är `linkedin.com/in/`) lämnas tomma.
- **Inget utkast i databasen:** utkastet ligger bara i webbläsarens minne. Från tavlan leds man till formuläret på Kandidater, så att det finns ett enda ställe där kandidater skapas.
- **Inga oavsiktliga släpp:** bara den streckade ytan tar emot filer. En fil som släpps på listan, ett kort eller någon annanstans gör ingenting, och webbläsaren öppnar den inte.

**Alternativ:** Att skapa kandidaten direkt utan kontroll gick snabbare men gav risk för felaktiga uppgifter om en verklig person.
