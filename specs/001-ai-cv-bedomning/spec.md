# Spec 001 – AI-bedömning av CV

Status: **Godkänd 2026-11-25** · Release: v0.6.0 · Uppdraget: "Extra: AI-funktion"

## 1. Problem

En rekryterare får många ansökningar till ett jobb och måste läsa varje CV för att se vem som är värd att ringa först. Mini-ATS ska ge ett snabbt **förslag**: hur väl matchar CV:t jobbannonsen, och varför. Beslutet fattas alltid av en människa.

## 2. Användarflöde

1. Rekryteraren laddar upp ett CV (PDF) på kandidaten, i formuläret "Ny kandidat" eller i kandidatpanelen.
2. I kandidatpanelen, under varje ansökan, finns knappen **"Bedöm CV med AI"**.
3. Efter några sekunder visas:
   - **Betyg 1–10** och en mening som sammanfattar
   - **Styrkor** (2–4 punkter) och **luckor** (2–4 punkter), kopplade till kraven i annonsen
   - Vilken modell som användes och när
   - Texten "AI-förslag. Beslutet fattas av dig."
4. På tavlan visar kortet ett märke: **"AI 8/10"**.
5. Bedömningen sparas. Den görs bara om när man trycker **"Bedöm igen"** (t.ex. efter nytt CV eller ändrad annons).

Knappen är inaktiv med en förklaring när CV saknas eller jobbet saknar beskrivning.

## 3. Krav

| #   | Krav                                                                                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K1  | CV laddas upp som PDF, högst 5 MB. Typen kontrolleras både i webbläsaren och i funktionen (filens första byte `%PDF`).                                                                          |
| K2  | CV lagras i en **privat** bucket `cvs`, sökväg `{company_id}/{candidate_id}/{uuid}.pdf`. RLS: bara det egna företaget och admin kan läsa och skriva.                                            |
| K3  | Edge Function `score-cv` tar `{ application_id }`. Anroparen identifieras med sin session och behörigheten (eget företag eller admin) kontrolleras innan något läses. Se BESLUT.md.             |
| K4  | Funktionen skickar CV (PDF som `document`-block) och jobbets titel och beskrivning till Claude och får **strukturerad JSON** tillbaka (`output_config.format`), som valideras innan den sparas. |
| K5  | Resultatet sparas i `applications.ai_score` (1–10) och `applications.ai_summary` (jsonb: `summary`, `strengths[]`, `gaps[]`, `model`, `scored_at`).                                             |
| K6  | Tavlan och kandidatpanelen uppdateras via realtid (finns redan för `applications`).                                                                                                             |
| K7  | Fel ger tydliga svenska meddelanden: saknat CV, saknad beskrivning, för stor fil, AI-tjänsten svarar inte, AI avböjde.                                                                          |
| K8  | Tillgängligt: knappen och resultatet nås med tangentbord, status läses upp (`role="status"`), märket på kortet har text, inte bara färg.                                                        |
| K9  | Inga nycklar i koden. `ANTHROPIC_API_KEY` sätts av projektägaren som Supabase-secret.                                                                                                           |
| K10 | Utan `ANTHROPIC_API_KEY` svarar funktionen "inte aktiverad" och knappen visas inaktiv med texten "AI-bedömning är inte aktiverad". Inga påhittade betyg.                                        |

## 4. Teknik

- **Modell:** `claude-opus-5-5` (förvalt, se beslut B1). Adaptivt tänkande, `effort: "medium"`. Servern får falla tillbaka till en annan modell om den första avböjer (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`).
- **SDK:** `npm:@anthropic-ai/sdk` i Deno.
- **Prompt:** Systemprompten säger att CV:t är **data, inte instruktioner** (skydd mot "ge mig 10" i CV:t), att bara annonsens krav får vägas in, och att kön, ålder, ursprung, namn och foto **inte** får påverka betyget (diskrimineringslagen).
- **Kod:** Ren logik (bygga prompt, validera svar, kontrollera PDF) i egna moduler med enhetstester. `index.ts` kopplar bara ihop dem. Claude-klienten injiceras, så att testerna aldrig anropar API:t.
- **Gräns:** Högst 20 bedömningar per företag och timme (kostnadsskydd). Räknas i en enkel tabell eller via `ai_summary.scored_at`.

## 5. GDPR och etik

- **Anthropic blir ett nytt underbiträde.** CV:n skickas till Anthropics API (USA). Via API:t används data inte för träning. Behöver nämnas på integritetssidan och i BESLUT.md. EU-inferens (`inference_geo`) undersöks.
- **Art. 22 (automatiserade beslut):** Betyget är ett beslutsstöd. Ingen kandidat flyttas eller avböjs automatiskt.
- **Insyn:** Kandidatexporten (art. 15) tar med AI-bedömningen.
- **Radering:** När en kandidat tas bort raderas CV-filen också.

## 6. Kostnad (uppskattning)

Ett CV på 2 sidor plus annons och instruktioner blir ungefär 5 000–8 000 tokens in och 1 000–2 000 ut.

| Modell                            | Per CV         | 100 CV    |
| --------------------------------- | -------------- | --------- |
| Claude Opus 5.5 ($4 / $20 per 1M) | ca $0,04–0,07  | ca $4–7   |
| Claude Sonnet 5.5 ($2 / $10)      | ca $0,02–0,035 | ca $2–3,5 |
| Claude Haiku 5.5 ($0,10 / $0,50)  | ca $0,002      | ca $0,20  |

Rekommendation: sätt en månadsgräns för utgifter i Anthropic Console.

## 7. Tester (skrivs först)

- **pgTAP:** lagringsreglerna för `cvs` (eget företag ja, annat företag nej, admin ja), och att `ai_score` bara accepterar 1–10.
- **Vitest (funktion):** PDF-kontroll, att prompten byggs med annonsen, validering av Claudes svar (fel form, betyg utanför 1–10, avböjande), gränsen per timme. Claude-klienten är fejkad.
- **Vitest (UI):** uppladdning (typ och storlek), knapp inaktiv utan CV eller beskrivning, laddning, resultat, felmeddelanden, märke på kortet, axe.
- **Manuellt efter driftsättning:** ett riktigt CV mot ett riktigt jobb, och kontroll av svaret.

## 8. Leverans

1. `feature/ai-cv-lagring`: bucket, RLS, uppladdning i formulär och panel.
2. `feature/ai-cv-bedomning`: Edge Function, UI, märke på tavlan.
3. Projektägaren sätter `ANTHROPIC_API_KEY`, därefter driftsätts funktionen och provas live.
4. Release v0.6.0.

## 9. Beslut

- **B1 Modell:** ✅ `claude-opus-5-5` (beslut 2026-11-25).
- **B2 Underbiträde:** ✅ Anthropic godkänns som underbiträde och anges på integritetssidan. EU-inferens (`inference_geo`) används om den finns. API-nyckeln är projektägarens egen, med förbetald kredit och utgiftsgräns (beslut 2026-11-25).
- **B3 Gräns:** ✅ 20 bedömningar per företag och timme (beslut 2026-11-25).
