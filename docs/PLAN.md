# Uppdrag och plan

Deadline: **tisdag 1 december 2026**

## Uppdraget

Bygg ett mini-ATS (applicant tracking system) som kan vara live hos en första kund så snabbt som möjligt.

### Kärnfunktioner

- [x] Som admin kan jag skapa konton (både admin- och kundkonton)
- [x] Som kund kan jag logga in
- [ ] Som kund kan jag lägga upp jobb jag söker kandidater till
- [ ] Som kund kan jag lägga till kandidater med profilinformation (t.ex. LinkedIn-länk)
- [ ] Som kund kan jag se en kompakt kanban-vy med alla mina kandidater
- [ ] Som kund kan jag filtrera kanban-vyn på jobb och kandidatnamn
- [ ] Som admin kan jag göra allt som kunder kan göra, åt dem

### Riktlinjer

- Supabase som backend (autentisering och databas)
- Utveckla så mycket som möjligt med AI-verktyg
- Fria antaganden kring kunder, önskemål och behov
- Bygg gärna ut med mer ATS-funktionalitet om tid finns
- Shippa ofta

### Extra: AI-funktion

- [ ] Enkel bedömning av kandidatens CV med hjälp av AI

### Leverans

- [ ] Admin-inloggning till plattformen
- [ ] Demovideo, 5 minuter (inklusive ett problem jag fick lösa under bygget)
- [ ] Antaganden i ett mejl
- [ ] Länk till publikt repo

## Gjort hittills

- [x] Projektskelett: Vite, React, TypeScript, Tailwind
- [x] Supabase-projekt i Stockholm (eu-north-1)
- [x] Databasschema: companies, profiles, jobs, candidates, applications
- [x] Row Level Security: kund ser bara sitt företag, admin ser allt
- [x] Roller via `app_metadata` så att användare inte kan ge sig själva admin
- [x] Inloggningssida och skyddade sidor
- [x] Edge Function `create-user` och adminsida för kunder och användare
- [x] "Agera som kund" med banner
- [x] Live på Vercel: https://mini-ats-kappa.vercel.app (v0.1)
- [x] Beslutslogg och problemlogg

## Plan

| Dag | Innehåll | Release |
|---|---|---|
| Tis 24 nov | Skelett, schema och RLS, inloggning, Edge Function för att skapa konton, adminsida för användare, "agera som kund"-läge, deploy till Vercel | v0.1 |
| Ons 25 – tor 26 nov | Jobb, kandidater, kandidatpanel, aktivitetshistorik | |
| Fre 27 – lör 28 nov | Kompakt kanban med drag-och-släpp, filter på jobb och namn, realtidsuppdatering | v0.2 |
| Sön 29 nov | AI: ladda upp CV, extrahera uppgifter och bedöm mot jobbannonsen | v0.3 |
| Mån 30 nov | Finputs, demodata, README, RLS-test och CI, inspelning av demo | v1.0 |
| Tis 1 dec | Leverans | |

## Utöver kraven

- Dra in ett CV i kanban → AI fyller i kandidaten och ger ett betyg med motivering
- Realtid: ändringar syns direkt för alla som har tavlan öppen
- "Agera som kund" med tydlig banner för admin
- Aktivitetshistorik per kandidat
- Automatiskt test som visar att en kund inte kan se en annan kunds data
