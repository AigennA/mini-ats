# Guide till Mini-ATS

Den här guiden visar hur Mini-ATS fungerar: vilka sidor som finns, vad man kan göra på dem och vilka funktioner som lagts till version för version. Bilderna är tagna i appen med påhittad demodata. E-postadresser är ersatta med exempeladresser.

**Live:** https://mini-ats-kappa.vercel.app

## Vad är Mini-ATS?

Ett enkelt rekryteringssystem (applicant tracking system). Ett kundföretag lägger upp jobb, lägger till kandidater och följer dem genom processen på en kanban-tavla. AI kan föreslå ett betyg för ett CV mot jobbannonsen och fylla i en ny kandidat från ett CV. Administratörer skapar konton och kan agera som en kund för att hjälpa till.

## Roller

| Roll                   | Ser                                         | Kan                                                                                         |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Rekryterare (kund)** | Bara sitt eget företags jobb och kandidater | Allt på Tavla, Kandidater och Jobb                                                          |
| **Admin**              | Alla kunder och användare                   | Skapa konton, sätta nytt lösenord för kunder, agera som en kund och då göra allt kunden kan |

Behörigheten kontrolleras i databasen, inte bara i gränssnittet. En kund kan aldrig läsa en annan kunds data, inte ens direkt via API:t.

## Sidorna

| Sida                                   | Vem                  | Kort                                                          |
| -------------------------------------- | -------------------- | ------------------------------------------------------------- |
| [Logga in](01-logga-in.md)             | Alla                 | Inloggning, automatisk utloggning                             |
| [Tavla](02-tavla.md)                   | Kund, admin som kund | Kanban med sex steg, filter, flytta kort, CV- och AI-märken   |
| [Kandidater](03-kandidater.md)         | Kund, admin som kund | Lista, ny kandidat, skapa från CV, kandidatpanel, CV och AI   |
| [Jobb](04-jobb.md)                     | Kund, admin som kund | Översikt, kort- och listvy, skapa, redigera, stänga           |
| [Administration](05-administration.md) | Admin                | Kunder, användare, skapa konto, nytt lösenord, agera som kund |
| [Övriga sidor](06-ovriga-sidor.md)     | Alla                 | Integritet, cookies, kontakt, felsidor                        |
| [Versioner](07-versioner.md)           | –                    | Vad som lagts till i varje release                            |

## Gemensamt för alla sidor

- **Meny:** Tavla, Kandidater, Jobb och (för admins) Administration. Under 1024 px blir menyn en hamburgermeny.
- **Startsida:** en kund kommer till Tavla. En admin kommer till Administration, eller till Tavla om hen agerar som en kund.
- **Färgtema:** ljust, mörkt eller följ systemet, uppe till höger. Valet sparas i webbläsaren.
- **Automatisk utloggning:** efter 30 minuter utan aktivitet visas en varning med nedräkning i 60 sekunder, sedan loggas man ut. Inloggningssidan berättar varför.
- **Offline:** utan anslutning visas en rad överst om att ändringar inte sparas.
- **Tangentbord:** allt går att göra utan mus, även att flytta kort på tavlan. "Hoppa till innehåll" är första länken på varje sida.
- **Tillgänglighet:** WCAG 2.2 AA. Märken har text och ikon, inte bara färg, och skärmläsare får samma information som syns.
- **Länkar som går att dela:** filter, öppen kandidat och öppna formulär ligger i adressen (t.ex. `?job=…`, `?candidate=…`).
