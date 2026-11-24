# Personuppgifter och GDPR

Teknisk beskrivning för utvecklare och granskare. Användarnas version finns på sidan `/integritet` (texten ligger i `src/i18n/sv.ts`).

## Roller

- **Personuppgiftsansvarig:** kunden (företaget som rekryterar) för uppgifterna om sina kandidater.
- **Personuppgiftsbiträde:** Mini-ATS.
- **Underbiträden:** Supabase (databas, inloggning, Edge Functions, realtid; region `eu-north-1`, Stockholm) och Vercel (levererar frontendens statiska filer; kan logga IP-adresser).

## Uppgifter som behandlas

| Vem       | Uppgifter                                          | Var                      | Ändamål                   | Lagringstid                                                                        |
| --------- | -------------------------------------------------- | ------------------------ | ------------------------- | ---------------------------------------------------------------------------------- |
| Kandidat  | namn, e-post, telefon, LinkedIn-länk, anteckningar | `candidates`             | rekrytering               | tills kunden tar bort; markeras efter 12 månaders inaktivitet (`RETENTION_MONTHS`) |
| Kandidat  | jobb, steg, AI-betyg (planerat)                    | `applications`           | rekrytering               | som ovan, raderas med kandidaten                                                   |
| Kandidat  | historik (vem, vad, när)                           | `activities`             | spårbarhet                | som ovan, raderas med kandidaten                                                   |
| Användare | namn, e-post, roll, företag                        | `auth.users`, `profiles` | inloggning och behörighet | så länge kontot finns                                                              |

Inga känsliga uppgifter (personnummer, hälsa) samlas in. Formuläret har bara namn som obligatoriskt fält (dataminimering).

## Rättigheter

- **Tillgång och dataportabilitet (art. 15, 20):** Kandidatpanelen → _Exportera data (JSON)_. Exporten skapas i webbläsaren och innehåller profil, CV-filnamn, ansökningar med AI-betyg och hela historiken, utan interna id:n.
- **Rättelse (art. 16):** Kandidatpanelen → _Redigera_.
- **Radering (art. 17):** Kandidatpanelen → _Ta bort kandidat_. Ansökningar och historik raderas med kandidaten (`on delete cascade`).
- **Lagringsminimering (art. 5):** kandidater utan aktivitet på 12 månader markeras i listan. Radering är kundens beslut, därför ingen automatisk radering.

## Webbläsaren

- **Inga cookies.** Ingen analys, inga annonser, ingen spårning, så ingen cookie-banner behövs.
- **Inga tredjepartsanrop:** typsnittet (Inter) ligger i appens eget paket. Enda externa tjänsten webbläsaren pratar med är Supabase i Stockholm.
- **`localStorage`:**

  | Nyckel                    | Innehåll                                       | Varför     |
  | ------------------------- | ---------------------------------------------- | ---------- |
  | `sb-<projekt>-auth-token` | Supabase-session (åtkomst- och förnyelsetoken) | inloggning |
  | `mini-ats:theme`          | `light`/`dark`/`system`                        | färgtema   |

  `sessionStorage`: `mini-ats:acting-as` (vilket företag en admin agerar som).

### Känd avvägning: sessionen i `localStorage`

Projektreglerna säger att känsliga uppgifter inte ska ligga i `localStorage`. Supabase sparar sessionen där som standard. I en ren webbapp utan egen server måste token ändå kunna läsas av JavaScript för att skickas till Supabase, så en `HttpOnly`-cookie skulle kräva en egen server (BFF) framför Supabase. Det är ett större steg än en första kundversion motiverar.

Risken är att en XSS-sårbarhet skulle kunna läsa token. Begränsningar:

- React escapar all text, och koden använder inte `dangerouslySetInnerHTML`. Säkerhetsgranskning görs före varje merge.
- Länkar till LinkedIn godtas bara som `http(s)` i både formulär och databas (CHECK-constraint).
- Åtkomsttoken gäller en timme. Admin kan logga ut en användare överallt (_Nytt lösenord_ avslutar alla sessioner).

**Nästa steg om kraven skärps:** en BFF med `HttpOnly`-, `Secure`- och `SameSite`-cookies, samt en Content-Security-Policy på Vercel.

## AI-bedömning av CV (planerad)

Om CV:n skickas till en AI-tjänst (t.ex. Anthropic) måste det ske från en Edge Function, inte från webbläsaren. Leverantörens databehandlingsavtal och överföring utanför EU ska kontrolleras och läggas till som underbiträde här och på `/integritet` innan funktionen används med riktiga kandidater.
