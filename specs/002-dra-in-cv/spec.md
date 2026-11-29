# Spec 002 – Skapa kandidat från CV ("Dra in CV")

Status: **Godkänd 2026-11-29** · Release: v0.7.0 · Bygger på [spec 001](../001-ai-cv-bedomning/spec.md)

## Problem

Att skriva av namn, e-post, telefon och LinkedIn från ett CV tar tid och blir fel. Rekryteraren ska kunna dra in CV:t och få formuläret ifyllt, men själv kontrollera och spara.

## Flöde

1. På **Kandidater** och **Tavla** finns ytan "Dra in ett CV (PDF) här" med knappen **Välj CV** (för tangentbord och den som inte kan dra).
2. Webbläsaren kontrollerar typ och storlek (PDF, högst 5 MB) och visar "Läser CV:t med AI…".
3. Formuläret **Ny kandidat** öppnas ifyllt med namn, e-post, telefon, LinkedIn och en kort sammanfattning i anteckningarna. CV:t är redan valt. En rad säger "Ifyllt av AI från CV:t. Kontrollera innan du sparar."
4. Rekryteraren rättar vid behov och sparar. Sedan gäller det vanliga flödet: kandidaten skapas, CV:t kopplas och ett valt jobb läggs på tavlan.
5. Från tavlan leder steg 3 till formuläret på Kandidater-sidan.

AI skapar aldrig en kandidat själv (GDPR art. 22 och korrekthet).

## Krav

| #   | Krav                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | Edge Function `parse-cv` tar `{ pdf_base64 }` från en inloggad användare med profil. Kontroll av storlek (högst 5 MB) och PDF-signatur.                                        |
| D2  | Claude (`claude-opus-5-5`, låg effort) svarar med strukturerad JSON: `full_name`, `email`, `phone`, `linkedin_url`, `summary`.                                                 |
| D3  | Svaret kontrolleras innan det skickas: e-post måste se ut som en e-postadress, LinkedIn måste vara en `linkedin.com/in/`-adress, längder begränsas. Annars lämnas fältet tomt. |
| D4  | Inget sparas i databasen förrän rekryteraren sparar formuläret.                                                                                                                |
| D5  | Fel ger svenska meddelanden: inte PDF, för stor fil, AI inte aktiverad, AI svarar inte, inget namn hittades.                                                                   |
| D6  | Tillgängligt: knapp som alternativ till att dra, status och fel läses upp.                                                                                                     |
| D7  | Integritetssidan och `docs/PRIVACY.md` beskriver att CV:t skickas till Anthropic även här.                                                                                     |

## Tester

- Funktionen: kontroll och tvätt av svaret, PDF och storlek, felvägar (Claude fejkas).
- UI: släpp en PDF → formuläret öppnas ifyllt med CV:t valt; fel visas; icke-PDF stoppas utan anrop; från tavlan leder det till formuläret; axe.
