# Mini-ATS

Ett enkelt rekryteringssystem (applicant tracking system). Admins skapar konton och kan agera som en kund. Kunder lägger upp jobb, lägger till kandidater med LinkedIn och CV, följer dem på en kanban-tavla och kan låta AI bedöma CV:t mot annonsen.

**Live:** https://mini-ats-kappa.vercel.app · Inloggningsuppgifter skickas separat.

Byggt som kodtest för Devotion Ventures AB, med React, TypeScript och Supabase.

## Kraven och var de finns

| Krav                                   | I appen                                                   |
| -------------------------------------- | --------------------------------------------------------- |
| Admin skapar konton (admin och kund)   | Administration → Skapa konto                              |
| Kund loggar in                         | Inloggningssidan                                          |
| Kund lägger upp jobb                   | Jobb → Nytt jobb                                          |
| Kandidater med profil (t.ex. LinkedIn) | Kandidater → Ny kandidat                                  |
| Kompakt kanban-vy med alla kandidater  | Tavla                                                     |
| Filtrera på jobb och kandidatnamn      | Tavla → sökfält och jobbval                               |
| Admin kan göra allt åt kunden          | Administration → Agera som kund (gul banner)              |
| Extra: AI-bedömning av CV              | Kandidatpanelen → Bedöm CV med AI; betyget syns på kortet |

## Mer än kraven

- **CV som PDF** i en privat lagringsyta; märke på tavlan och i kandidatlistan för vem som har CV och vilket AI-betyg den fått.
- **Dra in ett CV** på Kandidater eller Tavla: AI fyller i en ny kandidat, som du kontrollerar och sparar. Se [spec 002](specs/002-dra-in-cv/spec.md).
- **AI-bedömning med Claude:** betyg 1–10, styrkor och luckor mot annonsen. Ett förslag, inte ett beslut. Se [spec 001](specs/001-ai-cv-bedomning/spec.md).
- **Historik** per kandidat och **realtid** på tavlan.
- **GDPR:** integritetssida, export av en kandidats data (JSON), flagga för kandidater utan aktivitet på 12 månader, automatisk utloggning efter 30 minuter.
- **Tillgänglighet:** WCAG 2.2 AA, full tangentbordsnavigering (även flytt på tavlan), ljust och mörkt läge.
- **Responsivt:** alla sex kolumner syns på en vanlig bärbar dator (1366 px); på surfplatta och mobil scrollar tavlan en kolumn i taget.

## Arkitektur

- **Frontend:** React 19, TypeScript, Vite och Tailwind CSS v4. Hostas på Vercel.
- **Backend:** Supabase i Stockholm: Auth, Postgres med Row Level Security, Storage, Edge Functions (Deno) och Realtime.
- **Behörighet i databasen:** varje tabell har `is_admin() or company_id = my_company_id()`. En kund kan aldrig läsa en annan kunds data, inte ens via API:t. Roller, admins och företag ändras bara via Edge Functions eller av projektets ägare.
- **Edge Functions:** `create-user` (konton), `set-password` (lösenord för kunder och en själv), `score-cv` (AI-bedömning), `parse-cv` (fyll i kandidat från CV).

```
src/
  domain/      ren logik utan React eller Supabase (validering, tavla, GDPR, CV)
  data/        repositories (interface och Supabase-implementation)
  pages/       sidor
  components/  komponenter
  i18n/sv.ts   alla texter
  config.ts    alla inställningar
supabase/
  migrations/  schema, RLS och rättigheter som kod
  functions/   Edge Functions
  tests/       databastester (pgTAP)
```

## Kom igång lokalt

```bash
npm install
cp .env.example .env.local   # fyll i Supabase-projektets URL och publishable key
npm run dev
```

| Vad                   | Kommando                                                    |
| --------------------- | ----------------------------------------------------------- |
| Tester (Vitest)       | `npm test`                                                  |
| Databastester (pgTAP) | `npx supabase db start` och `npm run test:db`               |
| Lint, typer, format   | `npm run lint`, `npm run typecheck`, `npm run format:check` |
| Bygga                 | `npm run build`                                             |

## Driftsättning

- **Frontend:** Vercel bygger automatiskt vid push till `main`.
- **Databas:** `npx supabase db push --remote`
- **Edge Functions:** `npx supabase functions deploy <namn>`
- **AI:** sätt `ANTHROPIC_API_KEY` som Supabase-secret. Utan nyckel svarar AI-knappen "inte aktiverad".

## Kvalitet

- **394 tester** i Vitest (Testing Library, axe för tillgänglighet) och **68 databastester** i pgTAP för RLS, rättigheter, lagring och triggers.
- **CI** på varje push och PR: lint, typer, tester, bygge, pgTAP mot en tillfällig databas och gitleaks.
- **Git flow:** `main` (produktion), `develop`, `feature/*`; varje release taggad (v0.2.0 → v0.8.0).
- Test först, kod- och säkerhetsgranskning före varje merge.

## Dokumentation

- [Guide till Mini-ATS](docs/guide/README.md) – sidorna, funktionerna och versionerna, med bilder
- [Uppdrag och plan](docs/PLAN.md)
- [Beslutslogg](docs/BESLUT.md) – varför projektet ser ut som det gör
- [Problemlogg](docs/PROBLEM.md) – problem under bygget och hur de löstes
- [Personuppgifter och GDPR](docs/PRIVACY.md)
- [Spec 001: AI-bedömning av CV](specs/001-ai-cv-bedomning/spec.md)
- [Spec 002: Skapa kandidat från CV](specs/002-dra-in-cv/spec.md)
