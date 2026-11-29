# Mini-ATS – instruktioner för AI-assistenten

Ett enkelt ATS (applicant tracking system): kunder lägger upp jobb, lägger till kandidater och följer dem på en kanban-tavla. Admins skapar konton och kan agera som en kund.

## Arkitektur

- **Frontend:** React 19 + TypeScript + Vite, Tailwind CSS v4 (inte Sass). Hostas på Vercel.
- **Backend:** Supabase i Stockholm: Auth, Postgres med RLS, Edge Functions (Deno), Realtime.
- **Behörighet** avgörs i databasen: `is_admin() or company_id = my_company_id()` på varje tabell. Frontendens kontroller är bara för gränssnittet.
- **Lager i `src/`:**
  - `domain/` – ren logik utan React eller Supabase (validering, filter, tavla, GDPR)
  - `data/` – `repositories.ts` (interface) och `supabaseRepositories.ts` (implementation), injiceras via `RepositoriesContext`
  - `pages/`, `components/` – bara presentation; formulär tar `onSubmit`
  - `i18n/sv.ts` – alla texter i gränssnittet
  - `config.ts` – alla inställningar och konstanter
  - `index.css` – designtokens för ljust och mörkt läge
- **Edge Functions:** `create-user`, `set-password`, `score-cv` (AI-bedömning av CV) och `parse-cv` (fyll i ny kandidat från CV); båda kräver secret `ANTHROPIC_API_KEY`; gemensamt i `supabase/functions/_shared`.
- **Storage:** privat bucket `cvs` för CV (PDF); åtkomst via `can_access_cv()` per företag och kandidat.
- **Roller:** inloggade, även admins, får bara läsa `profiles` och `companies`. Konton skapas av `create-user`; roller och radering sköts av projektets ägare.

## Kommandon

| Vad                                          | Kommando                                      |
| -------------------------------------------- | --------------------------------------------- |
| Starta                                       | `npm run dev`                                 |
| Bygga                                        | `npm run build`                               |
| Lint / format                                | `npm run lint`, `npm run format:check`        |
| Typer                                        | `npm run typecheck`                           |
| Tester (frontend + Edge Function-validering) | `npm test`                                    |
| Databastester (pgTAP, kräver Docker)         | `npx supabase db start` och `npm run test:db` |
| Migrationer till produktion                  | `npx supabase db push --remote`               |
| Driftsätta funktioner                        | `npx supabase functions deploy <namn>`        |

## Regler

- **Git flow:** `main` (produktion), `develop`, `feature/*`, `hotfix/*`. `main` och `develop` är skyddade: bara PR med grön CI.
- **Commits:** svenska, Conventional Commits-prefix (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`, `style:`).
- **Fråga projektägaren innan push/PR/merge** (en gång per PR) och separat innan release till `main`.
- **Test först** (Vitest, Testing Library, axe; pgTAP för databasen). Kod- och säkerhetsgranskning före varje merge.
- **Ingen hårdkodning:** färger i tokens, texter i `sv.ts`, värden i `config.ts`.
- **Tillgänglighet:** WCAG 2.2 AA, full tangentbordsnavigering; kontrasten testas i `src/theme/contrast.test.ts`.
- **GDPR:** se `docs/PRIVACY.md`. Ingen riktig persondata i tester eller demodata.
- **Säkerhet:** inga hemligheter i repot (gitleaks i CI). Nya tabeller och funktioner får uttryckliga rättigheter i migrationen.
- Större ändringar i flera lager får en spec i `specs/<nr>-<namn>/` (requirements, design, tasks) innan koden.

## Dokumentation

- `docs/PLAN.md` – uppdraget, checklista och plan
- `docs/BESLUT.md` – beslutslogg
- `docs/PROBLEM.md` – problem som uppstod och hur de löstes
- `docs/PRIVACY.md` – personuppgifter och GDPR
