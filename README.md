# Mijn huisje

Persoonlijke website voor het huis: maandelijks inzicht in inkomsten/uitgaven, gemaakte
bouwkosten, een fotoalbum voor de bouwfoto's en een plek voor documenten. Gebouwd met
Next.js (App Router) en Supabase, net als het kantineportaal.

## 1. Supabase-project opzetten

1. Maak een gratis project op [supabase.com](https://supabase.com).
2. Open de **SQL Editor** en plak de inhoud van [`supabase/schema.sql`](supabase/schema.sql). Dit
   maakt de tabellen, beveiliging (RLS) en de twee storage buckets (`bouwfotos`, `documenten`) aan.
3. Ga naar **Authentication → Users → Add user** en maak één account aan (jouw e-mailadres +
   een wachtwoord). Er is bewust geen aanmeldpagina — alleen jij kunt inloggen.
4. Ga naar **Project Settings → API** en kopieer de **Project URL** en **anon public key**.

## 2. Lokaal opzetten

```bash
cp .env.local.example .env.local
```

Vul in `.env.local` de twee waarden uit stap 1.4 in, installeer daarna de dependencies en start
de ontwikkelserver:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) en log in met het account uit stap 1.3.

## 3. Online zetten (Vercel)

1. Push dit project naar een (privé) GitHub-repository.
2. Importeer de repository op [vercel.com](https://vercel.com/new).
3. Zet dezelfde twee environment variables (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in de Vercel projectinstellingen.
4. Deploy — klaar.

## Onderdelen

- **Overzicht** (`/dashboard`) — startpagina: totale kosten tot nu toe, beschikbaar
  (spaargeld + ontvangen schenkingen) en de voortgang naar de verhuisdatum.
- **Vast budget** (`/dashboard/budget`) — terugkerende inkomsten/uitgaven per categorie,
  omgerekend naar een maandbedrag.
- **Gemaakte kosten** (`/dashboard/kosten`) — bouw-/verbouwkosten, met optioneel een bonnetje
  of factuur als bijlage.
- **Eenmalige kosten** (`/dashboard/eenmalige-kosten`) — notaris, NHG en andere eenmalige kosten.
- **Schenkingen** (`/dashboard/schenkingen`) — bijdragen van familie voor het huis.
- **Spaardoelen** (`/dashboard/spaardoelen`) — maandelijkse spaartracker.
- **Aankopen** (`/dashboard/aankopen`) — inrichting per verdieping en kamer.
- **Bouwfoto's** (`/dashboard/fotos`) — fotoalbum, foto's worden privé opgeslagen in Supabase
  Storage.
- **Documenten** (`/dashboard/documenten`) — contracten, garanties, offertes en andere bestanden.

Wil je later meer secties toevoegen — laat het weten, dan bouwen we dat op dezelfde manier erbij.
