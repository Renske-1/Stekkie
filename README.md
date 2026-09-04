# Mijn huisje

Website om alles rond je huis bij te houden: budget, bouwkosten, aankopen, planning,
bouwfoto's, documenten en meer. Iedereen kan een eigen gratis account aanmaken — elk account
heeft zijn eigen volledig afgeschermde gegevens. Gebouwd met Next.js (App Router) en Supabase.

## 1. Supabase-project opzetten

1. Maak een gratis project op [supabase.com](https://supabase.com).
2. Open de **SQL Editor** en plak de inhoud van [`supabase/schema.sql`](supabase/schema.sql). Dit
   maakt de tabellen, beveiliging (RLS) en de storage buckets (`bouwfotos`, `documenten`,
   `inspiratie`) aan.
3. Ga naar **Authentication → Providers → Email** en zet **Confirm email** aan, zodat nieuwe
   gebruikers hun e-mailadres moeten bevestigen voordat ze kunnen inloggen.
4. Ga naar **Authentication → URL Configuration** en voeg zowel `http://localhost:3000` als je
   productie-URL (bijv. `https://huisportaal.vercel.app`) toe aan **Redirect URLs**. Zonder dit
   werken de bevestigings- en wachtwoord-reset-links niet.
5. Ga naar **Project Settings → API** en kopieer de **Project URL** en **anon public key**.

## 2. Lokaal opzetten

```bash
cp .env.local.example .env.local
```

Vul in `.env.local` de twee Supabase-waarden uit stap 1.5 in (`NEXT_PUBLIC_SITE_URL` staat al op
`http://localhost:3000`), installeer daarna de dependencies en start de ontwikkelserver:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — je ziet de landingspagina met een link om
een account aan te maken of in te loggen.

## 3. Online zetten (Vercel)

1. Push dit project naar een (privé) GitHub-repository.
2. Importeer de repository op [vercel.com](https://vercel.com/new).
3. Zet de drie environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `NEXT_PUBLIC_SITE_URL` — deze laatste op je echte Vercel-URL) in de Vercel projectinstellingen.
4. Deploy — klaar.

## Onderdelen

- **Overzicht** (`/dashboard`) — startpagina: totale kosten tot nu toe, beschikbaar
  (spaargeld + ontvangen schenkingen) en de voortgang naar de verhuisdatum.
- **Vast budget** (`/dashboard/budget`) — terugkerende inkomsten/uitgaven per categorie,
  omgerekend naar een maandbedrag.
- **Extra inkomsten** (`/dashboard/extra-inkomsten`) — bijverdiensten bijhouden (bijbaan, freelance werk, e.d.), met maandtotalen.
- **Gemaakte kosten** (`/dashboard/kosten`) — bouw-/verbouwkosten, met optioneel een bonnetje
  of factuur als bijlage.
- **Eenmalige kosten** (`/dashboard/eenmalige-kosten`) — notaris, NHG en andere eenmalige kosten.
- **Schenkingen** (`/dashboard/schenkingen`) — bijdragen van familie voor het huis.
- **Spaardoelen** (`/dashboard/spaardoelen`) — maandelijkse spaartracker.
- **Planning** (`/dashboard/planning`) — klussen en vakmensen inplannen, als bord of agenda.
- **Aankopen** (`/dashboard/aankopen`) — inrichting per verdieping en kamer.
- **Bouwfoto's** (`/dashboard/fotos`) — fotoalbum met mappen, privé opgeslagen in Supabase Storage.
- **Documenten** (`/dashboard/documenten`) — contracten, garanties, offertes en andere bestanden.
- **Inspiratie** (`/dashboard/inspiratie`) — TikTok- en Instagram-links met ideeën voor het huis.

Wil je later meer secties toevoegen — laat het weten, dan bouwen we dat op dezelfde manier erbij.
