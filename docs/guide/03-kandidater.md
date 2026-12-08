# Kandidater

[← Guide](README.md)

**Vem:** kund, och admin som agerar som kund. **Adress:** `/candidates`

![Kandidatlistan](bilder/kandidater.jpg)

## Listan

Alla företagets kandidater, även de som inte är kopplade till något jobb. Varje rad visar:

- avatar, namn och **✓ CV** eller **× CV**,
- jobben kandidaten är aktuell för och steget, t.ex. "UX-designer · Intervju", med **✦ AI 3/10** bredvid om CV:t har bedömts för det jobbet,
- datum då kandidaten lades till.

Kandidater utan aktivitet på över 12 månader får märket "Inaktiv i över 12 månader" och en påminnelse om att de bör tas bort (GDPR).

**Filtrera** på namn och jobb. Antalet träffar läses upp för skärmläsare.

## Ny kandidat

![Formuläret Ny kandidat](bilder/ny-kandidat.jpg)

1. Välj **+ Ny kandidat**.
2. Fyll i **Namn** (krävs), och om du vill **E-post**, **Telefon**, **LinkedIn** och **Anteckningar**.
3. Välj eventuellt ett **Jobb**. Bara öppna jobb visas.
4. Välj eventuellt ett **CV** (PDF, högst 5 MB). När ett CV är valt kan du **Byta CV** eller **Ta bort CV** innan du sparar.
5. Välj **Spara**. Kandidaten öppnas direkt i kandidatpanelen.

Fel visas vid fältet och fokus flyttas till det första felet. LinkedIn kan skrivas utan `https://`.

## Skapa kandidat från CV (AI)

Dra in en PDF i rutan överst (eller **Välj CV**). AI läser CV:t och fyller i namn, e-post, telefon, LinkedIn och en kort sammanfattning i anteckningarna. Formuläret visar "Ifyllt av AI från CV:t. Kontrollera uppgifterna innan du sparar." Inget sparas förrän du väljer **Spara**, och CV:t följer med. Filer som släpps utanför rutan ignoreras.

## Kandidatpanelen

![Kandidatpanelen](bilder/kandidatpanel.jpg)

Öppnas när du klickar på en kandidat (här eller på tavlan). Stängs med **×**, Escape eller ett klick utanför.

- **Profil:** e-post, telefon och LinkedIn som länkar, anteckningar. **Redigera** ändrar uppgifterna.
- **CV:** filkort med **Öppna CV** (länken gäller en minut), **Ta bort CV** (med bekräftelse) och **Byt CV**.
- **Jobb:** för varje jobb väljs steget i en lista, **Ta bort från jobbet** (med bekräftelse), och **Bedöm CV med AI**. **Lägg till i jobb** kopplar kandidaten till ett jobb till.
- **Historik:** när kandidaten lades till, lades till i jobb och flyttades mellan steg, med vem och när.
- **Exportera data (JSON):** alla uppgifter om kandidaten med hela historiken (GDPR art. 15 och 20).
- **Ta bort kandidat:** med bekräftelse. Historiken och CV-filen raderas också.

## AI-bedömning av CV

![AI-bedömning i kandidatpanelen](bilder/ai-bedomning.jpg)

1. Kandidaten behöver ett CV och jobbet en beskrivning.
2. Välj **Bedöm CV med AI** vid jobbet.
3. Efter några sekunder visas **AI-betyg 1–10**, en sammanfattning, **Styrkor** och **Luckor** mot annonsen, samt modell och datum.
4. Betyget syns som **✦ AI x/10** på tavlans kort och i listan. **Bedöm igen** gör en ny bedömning.

Bedömningen är ett **förslag**, inte ett beslut: "AI-förslag. Beslutet fattas av dig." Inga kandidater flyttas eller avböjs automatiskt. CV:t och annonsen skickas till Anthropic (Claude), som inte tränar på uppgifterna, se [Integritet](06-ovriga-sidor.md).
