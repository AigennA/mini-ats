# Mini-ATS

Ett enkelt applicant tracking system byggt med React och Supabase.

**Live:** https://mini-ats-kappa.vercel.app

## Kom igång

```bash
npm install
npm run dev
```

Kopiera `.env.example` till `.env.local` och fyll i Supabase-projektets URL och publishable key.

## Driftsättning

- **Frontend:** Vercel, deployas automatiskt vid push till `main`.
- **Databas:** `npx supabase db push --remote`
- **Edge Functions:** `npx supabase functions deploy create-user`

## Dokumentation

- [Uppdrag och plan](docs/PLAN.md)
- [Beslutslogg](docs/BESLUT.md)
- [Problemlogg](docs/PROBLEM.md)
