# Personuppgifter och GDPR

Teknisk beskrivning för utvecklare och granskare. Användarnas version finns på sidan `/integritet` (texten ligger i `src/i18n/sv.ts`).

## Roller

- **Personuppgiftsansvarig:** kunden (företaget som rekryterar) för uppgifterna om sina kandidater.
- **Personuppgiftsbiträde:** Mini-ATS.
- **Underbiträden:**
  - **Supabase:** databas, inloggning, lagring av CV, Edge Functions och realtid. Region `eu-north-1`, Stockholm.
  - **Vercel:** levererar frontendens statiska filer och kan logga IP-adresser.
  - **Anthropic:** AI-bedömning av CV och ifyllnad av en ny kandidat från ett CV (USA). Anlitas bara när kunden själv klickar på _Bedöm CV med AI_ eller drar in ett CV. Via API:t används data inte för att träna modeller.

## Uppgifter som behandlas

| Vem       | Uppgifter                                          | Var                                       | Ändamål                   | Lagringstid                                                                        |
| --------- | -------------------------------------------------- | ----------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------- |
| Kandidat  | namn, e-post, telefon, LinkedIn-länk, anteckningar | `candidates`                              | rekrytering               | tills kunden tar bort; markeras efter 12 månaders inaktivitet (`RETENTION_MONTHS`) |
| Kandidat  | CV (PDF, högst 5 MB)                               | Storage, privat bucket `cvs`              | rekrytering               | som ovan; filen raderas före kandidaten                                            |
| Kandidat  | jobb, steg, AI-betyg med styrkor och luckor        | `applications` (`ai_score`, `ai_summary`) | rekrytering               | som ovan, raderas med kandidaten                                                   |
| Kandidat  | historik (vem, vad, när)                           | `activities`                              | spårbarhet                | som ovan, raderas med kandidaten                                                   |
| Användare | namn, e-post, roll, företag                        | `auth.users`, `profiles`                  | inloggning och behörighet | så länge kontot finns                                                              |

Inga känsliga uppgifter (personnummer, hälsa) samlas in. Formuläret har bara namn som obligatoriskt fält (dataminimering).

## CV och lagring

- Sökvägen är `{företag}/{kandidat}/{id}_{filnamn}.pdf`. Lagringsreglerna kräver att kandidaten tillhör företaget i sökvägen och att användaren tillhör samma företag eller är admin. Testas i `supabase/tests/database/storage.test.sql`.
- Filer öppnas bara via en signerad länk som gäller i 60 sekunder (`CV_URL_TTL_SECONDS`).
- När en kandidat tas bort raderas CV-filen först. Går det inte finns kandidaten kvar, så att ingen fil blir kvar utan ägare. Samma sak om en uppladdad fil inte kan kopplas till kandidaten (`attachCv`).

## AI-bedömning (spec 001)

- Körs i Edge Functionen `score-cv`, aldrig från webbläsaren. API-nyckeln är en Supabase-secret.
- Skickas: CV:t (PDF) och jobbets titel, ort och beskrivning. Svar: betyg 1–10, sammanfattning, styrkor och luckor.
- Instruktionerna säger att CV:t är data och inte instruktioner, och att kön, ålder, ursprung, namn och foto inte får påverka bedömningen (diskrimineringslagen).
- **Art. 22:** betyget är ett beslutsstöd. Ingen kandidat flyttas eller avböjs automatiskt, och gränssnittet säger "AI-förslag. Beslutet fattas av dig".
- Högst 20 bedömningar per företag och timme. Bedömningen sparas och görs bara om på begäran.

## Skapa kandidat från CV (spec 002)

- Edge Functionen `parse-cv` skickar CV:t (PDF, högst 5 MB) till Claude och får tillbaka namn, e-post, telefon, LinkedIn och en kort sammanfattning.
- **Inget sparas** av funktionen. Uppgifterna fyller i formuläret _Ny kandidat_, som rekryteraren kontrollerar och sparar. Fält som inte ser rätt ut lämnas tomma.
- Instruktionerna säger att CV:t är data och att ålder, kön, ursprung, religion, hälsa och familj inte ska nämnas i sammanfattningen.
- Utkastet ligger bara i webbläsarens minne tills det sparas.

## Rättigheter

- **Tillgång och dataportabilitet (art. 15, 20):** Kandidatpanelen → _Exportera data (JSON)_. Exporten skapas i webbläsaren och innehåller profil, CV-filnamn, ansökningar med AI-betyg och motivering, och hela historiken, utan interna id:n.
- **Rättelse (art. 16):** Kandidatpanelen → _Redigera_.
- **Radering (art. 17):** Kandidatpanelen → _Ta bort kandidat_. CV-filen, ansökningar och historik raderas med kandidaten.
- **Lagringsminimering (art. 5):** kandidater utan aktivitet på 12 månader markeras i listan. Radering är kundens beslut, därför ingen automatisk radering.

## Säkerhet (art. 32)

- Behörighet i databasen (RLS) på varje tabell. Inloggade, även admins, får bara läsa `profiles` och `companies`; konton skapas av Edge Functions.
- Automatisk utloggning efter 30 minuter utan aktivitet, med varning en minut innan.

## Webbläsaren

- **Inga cookies.** Ingen analys, inga annonser, ingen spårning, så ingen cookie-banner behövs.
- **Inga tredjepartsanrop:** typsnitten ligger i appens eget paket. Enda externa tjänsten webbläsaren pratar med är Supabase i Stockholm.
- **`localStorage`:**

  | Nyckel                     | Innehåll                                       | Varför                                  |
  | -------------------------- | ---------------------------------------------- | --------------------------------------- |
  | `sb-<projekt>-auth-token`  | Supabase-session (åtkomst- och förnyelsetoken) | inloggning                              |
  | `mini-ats:theme`           | `light`/`dark`/`system`                        | färgtema                                |
  | `mini-ats:jobs-view`       | kort eller lista                               | vy på jobbsidan                         |
  | `mini-ats:last-activity`   | tidpunkt                                       | automatisk utloggning (delas av flikar) |
  | `mini-ats:sign-out-reason` | `user`/`idle`/`expired`                        | förklaring på inloggningssidan          |

  `sessionStorage`: `mini-ats:acting-as` (vilket företag en admin agerar som).

### Känd avvägning: sessionen i `localStorage`

Projektreglerna säger att känsliga uppgifter inte ska ligga i `localStorage`. Supabase sparar sessionen där som standard. I en ren webbapp utan egen server måste token ändå kunna läsas av JavaScript för att skickas till Supabase, så en `HttpOnly`-cookie skulle kräva en egen server (BFF) framför Supabase. Det är ett större steg än en första kundversion motiverar.

Risken är att en XSS-sårbarhet skulle kunna läsa token. Begränsningar:

- React escapar all text, och koden använder inte `dangerouslySetInnerHTML`. Säkerhetsgranskning görs före varje merge.
- Länkar till LinkedIn godtas bara som `http(s)` i både formulär och databas (CHECK-constraint).
- Åtkomsttoken gäller en timme. Admin kan logga ut en kund överallt (_Nytt lösenord_ avslutar alla sessioner), och automatisk utloggning sker efter 30 minuter utan aktivitet.

**Nästa steg om kraven skärps:** en BFF med `HttpOnly`-, `Secure`- och `SameSite`-cookies, samt en Content-Security-Policy på Vercel.
