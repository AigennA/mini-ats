# Tavla

[← Guide](README.md)

**Vem:** kund, och admin som agerar som kund. **Adress:** `/board`

![Tavlan i mörkt läge](bilder/tavla.jpg)

## Vad sidan visar

En kompakt kanban med alla kandidater som är kopplade till ett jobb, i sex steg: **Ny, Kontaktad, Intervju, Erbjudande, Anställd** och **Avböjd**. Varje kolumn visar hur många kandidater den har.

Varje kort har tre rader:

1. Avatar, kandidatens namn och jobbet.
2. Märken: **✓ CV** (grönt) eller **× CV** (rött) och, om CV:t har bedömts, **✦ AI 9/10**.
3. Dragreglage och pilknappar för att flytta kortet ett steg.

En kandidat som söker två jobb har ett kort per jobb.

## Så använder du den

- **Filtrera:** sök på namn och välj ett jobb. Filtret ligger i adressen och kan delas som länk.
- **Flytta ett kort:**
  - dra med mus eller finger, eller
  - använd pilknapparna på kortet, eller
  - med tangentbordet: fokusera dragreglaget, tryck mellanslag eller Enter, flytta med piltangenterna och släpp med mellanslag eller Enter. Escape avbryter. Skärmläsare får varje steg uppläst.
- **Öppna kandidaten:** klicka på kortet. Kandidatpanelen öppnas från höger, se [Kandidater](03-kandidater.md#kandidatpanelen).
- **Skapa kandidat från CV:** dra in en PDF i rutan "Dra in ett CV (PDF) här…" eller välj **Välj CV**. AI fyller i formuläret för ny kandidat, som du kontrollerar och sparar.
- **Många kandidater:** varje kolumn visar 20 kort åt gången. **Visa 20 till** visar fler.

## Bra att veta

- **Realtid:** flyttar en kollega ett kort syns det direkt, utan att ladda om sidan.
- Misslyckas en flytt läggs kortet tillbaka och ett meddelande visas.
- **Responsivt:** alla sex kolumner syns från 1366 px (vanlig bärbar dator). På surfplatta och mobil scrollar tavlan en kolumn i taget.

| Ljust läge                                     | Mobil (390 px)                             |
| ---------------------------------------------- | ------------------------------------------ |
| ![Tavlan i ljust läge](bilder/tavla-ljust.jpg) | ![Tavlan på mobil](bilder/tavla-mobil.jpg) |
