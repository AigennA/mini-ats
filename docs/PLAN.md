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

| Riktlinje              | Status | Kommentar                                                                                                                                                             |
| ---------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase som backend   | ✅     | Auth, Postgres med RLS, Edge Functions, Realtime. Region Stockholm                                                                                                    |
| Bygga med AI-verktyg   | ✅     | Claude Code genom hela bygget                                                                                                                                         |
| Egna antaganden        | ✅     | Samlas i [BESLUT.md](BESLUT.md). Sammanfattade i mejlet till JC                                                                                                       |
| Mer ATS-funktionalitet | ✅     | Historik, realtid, CV-uppladdning, skapa kandidat från CV med AI, CV- och AI-märken på tavlan och i kandidatlistan, automatisk utloggning, felsidor, skydd för roller |
| Shippa ofta            | ✅     | 19 taggade releaser, v0.2.0 → v0.7.0, varje release live på Vercel                                                                                                    |

### Extra: AI-funktion

| Krav                                   | Status    | Kommentar                                                                                                                                                                                       |
| -------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enkel AI-bedömning av CV               | ✅ v0.6.0 | Kandidatpanelen → Bedöm CV med AI. Edge Function `score-cv` skickar PDF och annons till `claude-opus-5-5`: betyg 1–10 med styrkor och luckor. Spec: [001](../specs/001-ai-cv-bedomning/spec.md) |
| Skapa kandidat från CV (utöver kravet) | ✅ v0.7.0 | Dra in ett CV på Kandidater eller Tavla: Edge Function `parse-cv` fyller i formuläret, rekryteraren kontrollerar och sparar. Spec: [002](../specs/002-dra-in-cv/spec.md)                        |
| Berätta i demon hur problemet angrips  | ✅        | Ingår i demovideon                                                                                                                                                                              |

### Leverans

| Leverans                             | Status | Kommentar                                                                         |
| ------------------------------------ | ------ | --------------------------------------------------------------------------------- |
| Admin-inloggning till plattformen    | ✅     | Admin- och kundkonto för JC och demodata. Uppgifterna skickade i mejlet           |
| Demovideo, 5 min (inkl. ett problem) | ✅     | Loom: kraven i ordning, AI, problemet med roller som admins kunde ändra via API:t |
| Antaganden i ett mejl                | ✅     | Skickat till JC 29 november                                                       |
| Länk till publikt repo               | ✅     | Repot publikt 29 november. Gitleaks skannar historiken i CI                       |

## Kvalitet

- **Tester:** 389 enhets- och komponenttester (Vitest, Testing Library, axe) och 68 databastester (pgTAP) för RLS, rättigheter, lagring, triggers och flytt på tavlan
- **CI:** lint, typer, tester, bygge, pgTAP mot tillfällig databas och gitleaks på varje push och PR
- **Granskning:** kod- och säkerhetsgranskning före varje merge
- **Tillgänglighet:** WCAG 2.2 AA, full tangentbordsnavigering, flytt utan att dra (2.5.7)
- **Git flow:** `main` (produktion), `develop`, `feature/*`, `hotfix/*`, taggade releaser

## Plan framåt

| Prioritet | Innehåll                                                                                                 | Release |
| --------- | -------------------------------------------------------------------------------------------------------- | ------- |
| P1        | LinkedIn-fältet ska bara godta en adress (i dag godtas text med mellanslag efter `https://`)             |         |
| P1        | Flikar i kandidatpanelen, kommentarer, intervjudatum på kortet (spec först)                              |         |
| P2        | Professionell logotyp-typografi för "Mini-ATS" (jämför alternativ)                                       |         |
| P2        | Kontaktformulär med skräppostskydd, lista för admins och GDPR-text (e-postavisering kräver e-posttjänst) |         |
| P2        | Mitt konto (eget namn och lösenord)                                                                      |         |
| P2        | Användarvillkor, PUB-avtal, tillgänglighetsredogörelse                                                   |         |

Levererat söndag 29 november (deadline tisdag 1 december): repot publikt, mejl med antaganden, demovideo och inloggning till JC.

Efter återkopplingen 30 november (v0.7.2): ett tomt formulär för ny kandidat låg kvar bakom panelen när kandidaten öppnades direkt efter att den sparats. Rättat, se [PROBLEM.md](PROBLEM.md). Samtidigt går ett valt CV nu att byta och ta bort innan kandidaten sparas.

## Idéer om tid finns

- Egna steg per kund
- Inbjudan och glömt lösenord via e-post (kräver egen SMTP)
