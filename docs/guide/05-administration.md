# Administration

[← Guide](README.md)

**Vem:** bara admins. **Adress:** `/admin`

![Kunder i Administration](bilder/admin-kunder.jpg)

## Kunder

Ett kort per kundföretag med antal användare, jobb och kandidater och datum då kunden lades till. **Sök kund** filtrerar.

- **Agera som kund →** öppnar kundens tavla. En gul banner överst visar "Du agerar som … Allt du gör sparas hos kunden." Admin kan då göra allt kunden kan. **Avsluta** går tillbaka. Valet gäller tills fliken stängs.
- **+ Lägg till användare** skapar en rekryterare till hos just den kunden.

## Skapa konto

![Skapa konto](bilder/admin-skapa-konto.jpg)

**+ Skapa konto** frågar först "Vad vill du skapa?":

| Val              | Skapar                                                           |
| ---------------- | ---------------------------------------------------------------- |
| **Ny kund**      | Ett nytt kundföretag och dess första rekryterare (kontaktperson) |
| **Ny användare** | En rekryterare till hos ett befintligt kundföretag               |
| **Ny admin**     | Personal som sköter plattformen och ser alla kunder              |

Ange namn, e-post och ett **tillfälligt lösenord** (minst 8 tecken, **Visa** visar det). Lösenordet skickas till användaren på säkert sätt. Kontot skapas av en Edge Function på servern, inte direkt från webbläsaren.

## Användare

![Användare i Administration](bilder/admin-anvandare.jpg)

Alla användare med namn, e-post, roll och företag. Sök på namn eller e-post och filtrera på roll.

**Nytt lösenord** finns för kunder och för det egna kontot. En admin kan inte byta lösenord åt en annan admin.

## Skydd

Admins kan inte ändra roller, ta bort admins eller radera företag, varken i gränssnittet eller via API:t. Det sköts bara av projektets ägare. Skyddet testas med databastester.
