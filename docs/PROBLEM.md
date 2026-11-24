# Problemlogg

Verkliga problem som uppstod under bygget: vad som inte fungerade, varför, och hur det löstes.

---

## 2026-11-24 – `supabase db push` försökte nå en lokal databas

**Vad hände:** Efter `supabase link` misslyckades `supabase db push` med `ECONNREFUSED 127.0.0.1:54322`.

**Varför:** Den här versionen av Supabase CLI riktar sig som standard mot en lokal Docker-stack, även när projektet är länkat. Ingen Docker kördes.

**Lösning:** `supabase db push --remote`. Felmeddelandet pekade själv ut flaggan, så det handlade mest om att läsa det ordentligt i stället för att börja installera Docker.

---
