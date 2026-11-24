# Uppdrag och plan

Deadline: **tisdag 1 december 2026** · Live: https://mini-ats-kappa.vercel.app

## Checklista mot uppdraget

Varje punkt i uppdragsmejlet, var den finns och hur den är verifierad.

### Kärnfunktioner

| Krav                                                       | Status    | Var / hur det verifieras                                                                        |
| ---------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------- |
| Admin kan skapa konton (admin och kund)                    | ✅ v0.1   | Administration → Skapa konto. Edge Function `create-user`, pgTAP-test för profilskapandet       |
| Kund kan logga in                                          | ✅ v0.2.1 | Inloggningssidan. Hotfix för saknade profiler, se [PROBLEM.md](PROBLEM.md)                      |
| Kund kan lägga upp jobb                                    | ✅ v0.2.0 | Jobb → Nytt jobb. `JobsPage.test.tsx`                                                           |
| Kund kan lägga till kandidater med profil (t.ex. LinkedIn) | ✅ v0.2.0 | Kandidater → Ny kandidat. `CandidatesPage.test.tsx`, URL-validering i klient och databas        |
| Kompakt kanban-vy med alla kandidater                      | ✅ v0.3.0 | Tavla (startsida). `BoardPage.test.tsx`                                                         |
| Filtrera kanban på jobb och kandidatnamn                   | ✅ v0.3.0 | Tavla → sökfält och jobbval. Jobbet sparas i adressen                                           |
| Admin kan göra allt åt kunden                              | ✅ v0.1   | Administration → Agera som kund (gul banner). RLS: `is_admin() or company_id = my_company_id()` |

### Riktlinjer

| Riktlinje              | Status | Kommentar                                                           |
| ---------------------- | ------ | ------------------------------------------------------------------- |
| Supabase som backend   | ✅     | Auth, Postgres med RLS, Edge Functions, Realtime. Region Stockholm  |
| Bygga med AI-verktyg   | ✅     | Claude Code genom hela bygget                                       |
| Egna antaganden        | 🟡     | Samlas i [BESLUT.md](BESLUT.md). Ska sammanfattas i mejlet          |
| Mer ATS-funktionalitet | ✅     | Aktivitetshistorik, realtid, lösenordsbyte för admin, kandidatpanel |
| Shippa ofta            | ✅     | v0.1 → v0.2.0 → v0.2.1 → v0.3.0, varje release live på Vercel       |

### Extra: AI-funktion

| Krav                                  | Status | Kommentar                                                                                                                                                                                                       |
| ------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enkel AI-bedömning av CV              | ⬜     | Plan: ladda upp CV (PDF) → Edge Function → Claude bedömer mot jobbannonsen → betyg 1–10 + motivering i `applications.ai_score`/`ai_summary`. **Kräver en API-nyckel för Claude** som sparas som Supabase-secret |
| Berätta i demon hur problemet angrips | ⬜     | Ingår i demomanuset                                                                                                                                                                                             |

### Leverans

| Leverans                             | Status | Att göra                                                                            |
| ------------------------------------ | ------ | ----------------------------------------------------------------------------------- |
| Admin-inloggning till plattformen    | ⬜     | Skapa ett separat demo-admin-konto (inte det personliga) och fyll i demodata        |
| Demovideo, 5 min (inkl. ett problem) | ⬜     | Manus: flöde kund → kanban → admin agerar som kund → problemet med saknade profiler |
| Antaganden i ett mejl                | ⬜     | Utkast från BESLUT.md                                                               |
| Länk till publikt repo               | ⬜     | Gitleaks-skanna hela historiken (görs redan i CI), sedan göra repot publikt         |

## Kvalitet

- **Tester:** 115 enhets-/komponenttester (Vitest, Testing Library, axe), 40 databastester (pgTAP) för RLS, triggers och flytt på tavlan
- **CI:** lint, typer, tester, bygge, pgTAP mot tillfällig databas och gitleaks på varje push och PR
- **Granskning:** kod- och säkerhetsgranskning före varje merge
- **Tillgänglighet:** WCAG 2.2 AA, full tangentbordsnavigering, flytt utan att dra (2.5.7)
- **Git flow:** `main` (produktion), `develop`, `feature/*`, `hotfix/*`, taggade releaser

## Plan framåt

| Dag                 | Innehåll                                                        | Release |
| ------------------- | --------------------------------------------------------------- | ------- |
| Tor 26 – fre 27 nov | Automatisk utloggning vid inaktivitet, demodata och demo-admin  | v0.3.x  |
| Lör 28 – sön 29 nov | AI-bedömning av CV (kräver API-nyckel)                          | v0.4.0  |
| Mån 30 nov          | Finputs, README, mejl med antaganden, inspelning av demo        | v1.0.0  |
| Tis 1 dec           | Leverans: göra repot publikt, skicka mejl, video och inloggning |         |

## Idéer om tid finns

- Dra in ett CV direkt på tavlan → AI fyller i kandidaten
- Egna steg per kund
- Inbjudan via e-post i stället för tillfälligt lösenord (kräver egen SMTP)
