-- Stekkie — database schema
-- Voer dit één keer uit in de Supabase SQL editor van je project.

-- 1. Maandelijkse inkomsten & uitgaven (huishoudboekje)
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  type text not null check (type in ('inkomsten', 'uitgaven')),
  category text not null,
  description text,
  amount numeric(10, 2) not null check (amount >= 0),
  created_at timestamptz not null default now()
);

alter table transactions enable row level security;

create policy "eigen transacties" on transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Gemaakte kosten rond de (ver)bouw van het huis
create table if not exists build_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  category text not null,
  description text,
  amount numeric(10, 2) not null check (amount >= 0),
  status text not null default 'betaald' check (status in ('gepland', 'betaald')),
  receipt_path text,
  created_at timestamptz not null default now()
);

alter table build_costs enable row level security;

create policy "eigen bouwkosten" on build_costs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Bouwfoto's (metadata; bestanden staan in storage bucket 'bouwfotos')
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null,
  caption text,
  taken_on date,
  folder text,
  created_at timestamptz not null default now()
);

alter table photos enable row level security;

create policy "eigen fotos" on photos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Documenten (metadata; bestanden staan in storage bucket 'documenten')
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null,
  name text not null,
  created_at timestamptz not null default now()
);

alter table documents enable row level security;

create policy "eigen documenten" on documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Storage buckets (privé, alleen ingelogde gebruiker kan bij eigen bestanden)
insert into storage.buckets (id, name, public)
values ('bouwfotos', 'bouwfotos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('documenten', 'documenten', false)
on conflict (id) do nothing;

create policy "eigen fotobestanden" on storage.objects
  for all using (bucket_id = 'bouwfotos' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'bouwfotos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "eigen documentbestanden" on storage.objects
  for all using (bucket_id = 'documenten' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'documenten' and auth.uid()::text = (storage.foldername(name))[1]);

-- 6. Vast maandelijks budget (terugkerende inkomsten/uitgaven met frequentie)
create table if not exists budget_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  section text not null check (
    section in ('inkomen', 'sparen', 'huishouden', 'wonen', 'vervoer', 'verzekeringen', 'persoonlijk', 'reservering')
  ),
  name text not null,
  amount numeric(10, 2) not null check (amount >= 0),
  frequency text not null check (frequency in ('week', 'tweeweken', 'vierweken', 'maand', 'kwartaal', 'jaar')),
  created_at timestamptz not null default now()
);

alter table budget_items enable row level security;

create policy "eigen budgetposten" on budget_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Aankopen (inrichting per verdieping/kamer)
create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  floor text,
  room text,
  category text not null check (
    category in ('Algemeen', 'Electronica', 'Meubilair', 'Accessoires', 'Tuin', 'Meerwerk')
  ),
  item text not null,
  amount_now numeric(10, 2) not null default 0,
  amount_later numeric(10, 2) not null default 0,
  paid_amount numeric(10, 2) not null default 0,
  receipt_path text,
  created_at timestamptz not null default now()
);

alter table purchases enable row level security;

create policy "eigen aankopen" on purchases
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Gekregen schenkingen
create table if not exists gifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  amount numeric(10, 2) not null,
  status text not null default 'open' check (status in ('open', 'ontvangen')),
  arranged_by text,
  created_at timestamptz not null default now()
);

alter table gifts enable row level security;

create policy "eigen schenkingen" on gifts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Eenmalige kosten (notaris, NHG e.d.)
create table if not exists one_time_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description text not null,
  amount numeric(10, 2) not null,
  status text not null default 'open' check (status in ('open', 'betaald')),
  paid_by text,
  created_at timestamptz not null default now()
);

alter table one_time_costs enable row level security;

create policy "eigen eenmalige kosten" on one_time_costs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 10. Spaardoelen (maandelijkse spaartracker)
create table if not exists savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month date not null,
  start_balance numeric(10, 2),
  monthly_goal numeric(10, 2) not null,
  end_balance numeric(10, 2),
  created_at timestamptz not null default now(),
  unique (user_id, month)
);

alter table savings_goals enable row level security;

create policy "eigen spaardoelen" on savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 11. Instellingen voor het huis (bijv. verhuisdatum), één rij per gebruiker
create table if not exists house_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  move_in_date date,
  updated_at timestamptz not null default now()
);

alter table house_settings enable row level security;

create policy "eigen instellingen" on house_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 12. Planning (klussen/vakmensen inplannen)
create table if not exists planning_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  contractor text,
  start_date date,
  end_date date,
  status text not null default 'gepland' check (status in ('gepland', 'bezig', 'klaar')),
  notes text,
  created_at timestamptz not null default now()
);

alter table planning_tasks enable row level security;

create policy "eigen planning" on planning_tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 13. Koppeling: een aankoop kan aan een planningstaak hangen (bv. "Keuken" -> "Keuken plaatsen")
alter table purchases
  add column if not exists planning_task_id uuid references planning_tasks (id) on delete set null;

-- 14. Inspiratie (opgeslagen TikTok/Instagram links, evt. met screenshot)
create table if not exists inspirations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform text not null default 'anders' check (platform in ('tiktok', 'instagram', 'anders')),
  url text not null,
  category text,
  note text,
  image_path text,
  created_at timestamptz not null default now()
);

alter table inspirations enable row level security;

create policy "eigen inspiratie" on inspirations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('inspiratie', 'inspiratie', false)
on conflict (id) do nothing;

create policy "eigen inspiratiebestanden" on storage.objects
  for all using (bucket_id = 'inspiratie' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'inspiratie' and auth.uid()::text = (storage.foldername(name))[1]);

-- 15. Kantineloon (wekelijkse inkomsten uit kantinewerk)
create table if not exists canteen_wages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  amount numeric(10, 2) not null check (amount >= 0),
  hours numeric(5, 2),
  note text,
  created_at timestamptz not null default now()
);

alter table canteen_wages enable row level security;

create policy "eigen kantineloon" on canteen_wages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 16. "Kantineloon" hernoemd naar generieke "extra inkomsten" (voor elke bijverdienste, niet alleen kantinewerk)
alter table canteen_wages rename to extra_income;
alter policy "eigen kantineloon" on extra_income rename to "eigen extra inkomsten";

-- 17. Spaarpotjes (envelope budgeting: los sparen voor specifieke dingen, naast de maandelijkse spaardoelen)
create table if not exists savings_buckets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric(10, 2),
  note text,
  created_at timestamptz not null default now()
);

alter table savings_buckets enable row level security;

create policy "eigen spaarpotjes" on savings_buckets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists savings_bucket_entries (
  id uuid primary key default gen_random_uuid(),
  bucket_id uuid not null references savings_buckets (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount numeric(10, 2) not null,
  date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

alter table savings_bucket_entries enable row level security;

create policy "eigen spaarpotje-mutaties" on savings_bucket_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 18. Kostenverdeler voor stellen (rekenhulp binnen één account, geen gedeeld huishouden)
create table if not exists household_split (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  person1_name text not null default 'Persoon 1',
  person1_income numeric(10, 2) not null default 0,
  person2_name text not null default 'Persoon 2',
  person2_income numeric(10, 2) not null default 0,
  method text not null default 'inkomen' check (method in ('inkomen', 'gelijk')),
  updated_at timestamptz not null default now()
);

alter table household_split enable row level security;

create policy "eigen verdeling" on household_split
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 19. Fix: user_id op household_split miste een default, waardoor inserts de RLS-policy schonden
alter table household_split alter column user_id set default auth.uid();

-- 20. Startpunt voor nieuwe gebruikers: bij registratie automatisch een handjevol
-- voorbeeldposten (bedrag € 0) aanmaken in Vast budget, één per categorie, zodat
-- een nieuw account niet met een volledig lege pagina begint. Raakt geen bestaande
-- gebruikers/accounts — de trigger draait alleen bij een nieuwe registratie.
create or replace function public.seed_default_budget_items()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.budget_items (user_id, section, name, amount, frequency)
  values
    (new.id, 'inkomen', 'Netto inkomen', 0, 'maand'),
    (new.id, 'sparen', 'Sparen', 0, 'maand'),
    (new.id, 'huishouden', 'Boodschappen', 0, 'maand'),
    (new.id, 'wonen', 'Huur of hypotheek', 0, 'maand'),
    (new.id, 'vervoer', 'Vervoer', 0, 'maand'),
    (new.id, 'verzekeringen', 'Zorgverzekering', 0, 'maand'),
    (new.id, 'persoonlijk', 'Abonnementen', 0, 'maand'),
    (new.id, 'reservering', 'Kleding', 0, 'maand');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_seed_budget on auth.users;

create trigger on_auth_user_created_seed_budget
  after insert on auth.users
  for each row execute function public.seed_default_budget_items();

-- 21. Pagina's kunnen verbergen (bv. Schenkingen niet nodig) via een nieuwe Beheer-pagina
alter table house_settings add column if not exists hidden_pages text[] not null default '{}';

-- 22. Optionele eigen foto bovenaan Overzicht (i.p.v. de vaste "ons huis"-foto), via Beheer
alter table house_settings add column if not exists overview_photo_path text;

insert into storage.buckets (id, name, public)
values ('overzicht', 'overzicht', false)
on conflict (id) do nothing;

create policy "eigen overzichtfoto" on storage.objects
  for all using (bucket_id = 'overzicht' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'overzicht' and auth.uid()::text = (storage.foldername(name))[1]);

-- 23. Onderhoudsplanner met herinneringen (Fase H4)
create table if not exists maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  frequency_months integer not null default 12 check (frequency_months > 0),
  last_done date,
  note text,
  created_at timestamptz not null default now()
);

alter table maintenance_tasks enable row level security;

create policy "eigen onderhoud" on maintenance_tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 24. Kostenverdeler: lopend logboek van gedeelde uitgaven (Fase H5)
create table if not exists shared_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null default current_date,
  description text not null,
  amount numeric(10, 2) not null check (amount >= 0),
  paid_by text not null check (paid_by in ('person1', 'person2')),
  created_at timestamptz not null default now()
);

alter table shared_expenses enable row level security;

create policy "eigen gedeelde uitgaven" on shared_expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 25. Gemaakte kosten: al betaald bedrag per post bijhouden (voortgang, net als bij Aankopen),
-- en de "Meerwerk"-posten van Aankopen hierheen verplaatsen (die pasten daar inhoudelijk beter).
alter table build_costs add column if not exists paid_amount numeric(10, 2) not null default 0;

-- Bestaande "betaald"-posten telden voorheen niet mee in een apart bedrag; die tellen nu als volledig betaald.
update build_costs set paid_amount = amount where status = 'betaald' and paid_amount = 0;

insert into build_costs (user_id, date, category, description, amount, paid_amount, status, receipt_path)
select
  user_id,
  created_at::date,
  'Meerwerk',
  item,
  amount_now,
  paid_amount,
  case when paid_amount >= amount_now then 'betaald' else 'gepland' end,
  receipt_path
from purchases
where category = 'Meerwerk';

delete from purchases where category = 'Meerwerk';

alter table purchases drop constraint if exists purchases_category_check;
alter table purchases add constraint purchases_category_check
  check (category in ('Algemeen', 'Electronica', 'Meubilair', 'Accessoires', 'Tuin'));

-- 26. Toegangscode: optioneel vergrendelscherm na 10 min inactiviteit, per gebruiker in te stellen via Beheer.
-- Alleen een hash wordt opgeslagen; null betekent "geen code ingesteld, functie uit".
alter table house_settings add column if not exists lock_code_hash text;

-- 27. Eenmalige kosten samenvoegen met Kosten (allebei "kosten die niet maandelijks terugkomen",
-- functioneel hetzelfde soort registratie — zie ook Meerwerk-migratie in sectie 25).
insert into build_costs (user_id, date, category, description, amount, paid_amount, status, receipt_path)
select
  user_id,
  created_at::date,
  'Aankoopkosten',
  case when paid_by is not null and paid_by <> '' then description || ' (' || paid_by || ')' else description end,
  amount,
  case when status = 'betaald' then amount else 0 end,
  case when status = 'betaald' then 'betaald' else 'gepland' end,
  null
from one_time_costs;

drop table if exists one_time_costs;

-- 28. Vast budget: per post markeren of het bedrag een schatting is of definitief, zodat
-- zichtbaar wordt hoe betrouwbaar het berekende overschot is. Bestaande posten starten als
-- schatting (default true) — dat is voor de meeste huidige gebruikers ook gewoon de waarheid.
alter table budget_items add column if not exists is_estimate boolean not null default true;

-- 29. Vast budget: hoofdposten (categorieën) worden een per-gebruiker beheerbare tabel i.p.v.
-- een vaste lijst van 8 — Renske wil zelf hoofdposten kunnen toevoegen/verwijderen, en de
-- pagina splitst in Inkomsten/Uitgaven-tabbladen. "role" behoudt het speciale gedrag van de
-- oude 'sparen'/'wonen'-categorieën (saldoberekening resp. Woonlastencheck), ongeacht hoe de
-- hoofdpost heet.
create table if not exists budget_sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null,
  type text not null check (type in ('inkomsten', 'uitgaven')),
  role text not null default 'normaal' check (role in ('normaal', 'sparen', 'wonen')),
  created_at timestamptz not null default now()
);

alter table budget_sections enable row level security;

create policy "eigen budget-hoofdposten" on budget_sections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table budget_items add column if not exists section_id uuid references budget_sections (id) on delete cascade;

-- Voor elke bestaande gebruiker: één hoofdpost per unieke 'section'-waarde die ze al gebruiken.
insert into budget_sections (user_id, label, type, role)
select distinct
  user_id,
  case section
    when 'inkomen' then 'Inkomen'
    when 'sparen' then 'Sparen'
    when 'huishouden' then 'Huishouden'
    when 'wonen' then 'Wonen'
    when 'vervoer' then 'Vervoer'
    when 'verzekeringen' then 'Verzekeringen'
    when 'persoonlijk' then 'Persoonlijk'
    when 'reservering' then 'Reserveringsuitgaven'
    else initcap(section)
  end,
  case when section = 'inkomen' then 'inkomsten' else 'uitgaven' end,
  case section when 'sparen' then 'sparen' when 'wonen' then 'wonen' else 'normaal' end
from budget_items
where section_id is null;

update budget_items bi
set section_id = bs.id
from budget_sections bs
where bi.section_id is null
  and bs.user_id = bi.user_id
  and bs.label = case bi.section
    when 'inkomen' then 'Inkomen'
    when 'sparen' then 'Sparen'
    when 'huishouden' then 'Huishouden'
    when 'wonen' then 'Wonen'
    when 'vervoer' then 'Vervoer'
    when 'verzekeringen' then 'Verzekeringen'
    when 'persoonlijk' then 'Persoonlijk'
    when 'reservering' then 'Reserveringsuitgaven'
    else initcap(bi.section)
  end;

alter table budget_items alter column section_id set not null;
alter table budget_items drop column if exists section;

create or replace function public.seed_default_budget_items()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  with new_sections as (
    insert into public.budget_sections (user_id, label, type, role)
    values
      (new.id, 'Inkomen', 'inkomsten', 'normaal'),
      (new.id, 'Sparen', 'uitgaven', 'sparen'),
      (new.id, 'Huishouden', 'uitgaven', 'normaal'),
      (new.id, 'Wonen', 'uitgaven', 'wonen'),
      (new.id, 'Vervoer', 'uitgaven', 'normaal'),
      (new.id, 'Verzekeringen', 'uitgaven', 'normaal'),
      (new.id, 'Persoonlijk', 'uitgaven', 'normaal'),
      (new.id, 'Reserveringsuitgaven', 'uitgaven', 'normaal')
    returning id, label
  )
  insert into public.budget_items (user_id, section_id, name, amount, frequency)
  select new.id, new_sections.id, item_names.item_name, 0, 'maand'
  from new_sections
  join (values
    ('Inkomen', 'Netto inkomen'),
    ('Sparen', 'Sparen'),
    ('Huishouden', 'Boodschappen'),
    ('Wonen', 'Huur of hypotheek'),
    ('Vervoer', 'Vervoer'),
    ('Verzekeringen', 'Zorgverzekering'),
    ('Persoonlijk', 'Abonnementen'),
    ('Reserveringsuitgaven', 'Kleding')
  ) as item_names(label, item_name) on item_names.label = new_sections.label;

  return new;
end;
$$;

-- 30. Toegangscode: brute-force-bescherming. Zonder dit kon iemand onbeperkt codes proberen
-- via het vergrendelscherm. Na 5 foute pogingen moet je even wachten voor je het opnieuw mag
-- proberen (oplopend: 30s, 60s, 120s, ... verdubbelt elke keer opnieuw 5 pogingen mis gaan).
alter table house_settings add column if not exists lock_failed_attempts int not null default 0;
alter table house_settings add column if not exists lock_locked_until timestamptz;

-- 31. Welkomstbanner op Overzicht voor nieuwe gebruikers (kritiekpunt: geen "wat nu?"-moment
-- na registratie). Blijft staan tot de gebruiker 'm zelf wegklikt.
alter table house_settings add column if not exists welcome_dismissed boolean not null default false;

-- 32. Bouwdepot: het totale bedrag dat gereserveerd is bij de hypotheekverstrekker voor de
-- bouw/verbouwing. Het resterende bedrag wordt op de Kosten-pagina berekend als dit totaal
-- min wat er al daadwerkelijk aan build_costs betaald is.
alter table house_settings add column if not exists bouwdepot_totaal numeric;

-- 33. Vuilnis-herinnering: adres (als BAG-id + leesbare omschrijving) bij de Afvalstoffendienst
-- ('s-Hertogenbosch e.o.), zodat de eerstvolgende ophaaldata per afvalstroom live opgehaald
-- kunnen worden op de nieuwe Vuilnis-pagina. Eenmalig ingesteld via postcode + huisnummer.
alter table house_settings add column if not exists vuilnis_bagid text;
alter table house_settings add column if not exists vuilnis_adres text;

-- 34. Pushmeldingen op de telefoon voor de bestaande herinneringen (belletje). Eén gebruiker kan
-- meerdere abonnementen hebben (telefoon + desktop apart). push_notifications_sent voorkomt dat
-- dezelfde gebeurtenis dagenlang herhaald wordt gemeld — puur een bewaartabel, geen UI leest hem.
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
create policy "eigen pushabonnementen" on push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists push_notifications_sent (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reminder_id text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, reminder_id)
);
alter table push_notifications_sent enable row level security;
create policy "eigen verstuurde meldingen" on push_notifications_sent
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 35. Vakmensen: contactgegevens bewaren van aannemers/klussers die goed werk leverden, zodat je
-- ze niet opnieuw hoeft op te zoeken bij een volgend klusje (uit de Tips-pagina).
create table if not exists contractors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  trade text,
  phone text,
  email text,
  note text,
  created_at timestamptz not null default now()
);
alter table contractors enable row level security;
create policy "eigen vakmensen" on contractors
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 36. Boodschappen voor de bouwmarkt/klus: een simpel af-te-vinken lijstje, los van de financiële
-- Aankopen-pagina (die gaat over grotere, bijgehouden bouw-aankopen met bedragen/bonnetjes).
create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  note text,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
alter table shopping_items enable row level security;
create policy "eigen boodschappen" on shopping_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 37. Zelf de volgorde van de navigatie-links kunnen slepen via Beheer. Per groep (bv. "Huis")
-- een array van link-keys in de gewenste volgorde; ontbrekende/nieuwe links vallen terug op de
-- standaardvolgorde uit src/lib/navigation.ts.
alter table house_settings add column if not exists nav_order jsonb;

-- 38. Meldingen-pagina: herinneringen (dezelfde als in het belletje) kunnen als "gezien" worden
-- gemarkeerd, zodat ze niet meer in het belletje verschijnen tot het weer een nieuwe gebeurtenis
-- is (reminder-id's wisselen vanzelf bij een nieuwe datum/vervaldatum, zie src/lib/notifications.ts).
create table if not exists seen_notifications (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reminder_id text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, reminder_id)
);
alter table seen_notifications enable row level security;
create policy "eigen geziene meldingen" on seen_notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 39. Navigatie verder aanpasbaar via Beheer: eigen namen voor pagina's (nav_labels, key -> tekst)
-- en zelf hoofdgroepen kunnen aanmaken/hernoemen/herschikken (nav_groups, geordende lijst van
-- {id, label} — id blijft vast zodra een groep bestaat, ook als de gebruiker 'm later hernoemt,
-- zodat nav_order daar via diezelfde id naar kan blijven verwijzen).
alter table house_settings add column if not exists nav_labels jsonb;
alter table house_settings add column if not exists nav_groups jsonb;

-- 40. Opmerkingen bij documenten, bv. "betaald op 9-9".
alter table documents add column if not exists note text;

-- 41. Beheerdersaccount: los van gewone gebruikersaccounts, kan (in de toekomst) functies zien
-- die nog niet voor iedereen live staan. Standaard uit; hieronder meteen aangezet voor Renske's
-- eigen account (enige beheerder).
alter table house_settings add column if not exists is_admin boolean not null default false;

insert into house_settings (user_id, is_admin)
select id, true from auth.users where email = 'renskeroovers7@gmail.com'
on conflict (user_id) do update set is_admin = true;

-- 42. Landingspagina-inhoud zelf aan te passen door de beheerder (titel, tekst, functielijstjes,
-- hero-afbeelding). Eén gedeelde rij i.p.v. per-gebruiker — de landingspagina is ook zichtbaar
-- voor uitgelogde bezoekers, dus publiek leesbaar, maar alleen door de beheerder te wijzigen.
create table if not exists site_content (
  id text primary key default 'landing',
  hero_title text not null default 'Houd overzicht tijdens de bouw of verbouwing van je huis',
  hero_subtitle text not null default 'Budget, gemaakte kosten, aankopen per kamer, schenkingen, sparen, planning met vakmensen, bouwfoto''s en inspiratie — allemaal op één plek. Gratis, en alleen zichtbaar voor jou.',
  hero_image_path text,
  feature_groups jsonb not null default '[{"title":"Financieel","color":"accent","items":["Vast budget","Extra inkomsten","Kosten","Schenkingen","Sparen"]},{"title":"Huis","color":"teal","items":["Planning","Aankopen","Bouwfoto''s","Documenten","Inspiratie"]}]',
  updated_at timestamptz not null default now()
);

insert into site_content (id) values ('landing') on conflict (id) do nothing;

alter table site_content enable row level security;

create policy "iedereen kan de landingspagina-inhoud lezen" on site_content
  for select using (true);

create policy "alleen beheerder kan de landingspagina-inhoud wijzigen" on site_content
  for update using (
    exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true)
  )
  with check (
    exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true)
  );

insert into storage.buckets (id, name, public)
values ('site-content', 'site-content', true)
on conflict (id) do nothing;

create policy "alleen beheerder kan de hero-afbeelding wijzigen" on storage.objects
  for all using (
    bucket_id = 'site-content' and exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true)
  )
  with check (
    bucket_id = 'site-content' and exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true)
  );

-- 43. Verbouwing/verhuizing is voor de meeste gebruikers straks een optionele extra, geen
-- hoofdtaak — een aan/uit-schakelaar (Beheer) toont of verbergt de bouw-specifieke pagina's
-- (Planning, Aankopen, Bouwfoto's, Inspiratie, Tijdlijn, Boodschappen). Nieuwe accounts starten
-- met deze functies uit (default false); bestaande accounts behouden hun huidige weergave (hier
-- expliciet op true gezet).
alter table house_settings add column if not exists renovation_mode boolean not null default false;

update house_settings set renovation_mode = true;

-- 44. Onvoorziene kosten: eenmalige uitgaven buiten het vaste budget (bv. een reparatie bij de
-- garage), met optioneel een gescand bonnetje/foto als bewijs. Bestanden staan in de bestaande
-- privé-bucket 'documenten' (map bonnetjes/), dus geen nieuwe bucket nodig.
create table if not exists unexpected_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  category text not null,
  description text,
  amount numeric(10, 2) not null check (amount >= 0),
  receipt_path text,
  created_at timestamptz not null default now()
);

alter table unexpected_costs enable row level security;

create policy "eigen onvoorziene kosten" on unexpected_costs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 45. Beveiliging: de RLS-policy op house_settings liet een ingelogde gebruiker zijn eigen rij
-- vrij wijzigen, dus ook de is_admin-vlag — via de API had iedereen zichzelf beheerder kunnen
-- maken (en zo de landingspagina kunnen aanpassen). Deze trigger zorgt dat is_admin alleen nog
-- buiten een gebruikerssessie (SQL-editor/service-role, waar auth.uid() leeg is) te wijzigen is.
create or replace function protect_house_settings_admin()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    else
      new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_house_settings_admin on house_settings;
create trigger protect_house_settings_admin
  before insert or update on house_settings
  for each row execute function protect_house_settings_admin();

-- Eenmalige opruiming: alleen Renske's eigen account blijft beheerder.
update house_settings set is_admin = false
where user_id <> (select id from auth.users where email = 'renskeroovers7@gmail.com');

-- 46. Registratie open/dicht: standaard dicht (alleen bestaande accounts kunnen inloggen).
-- De beheerder zet dit later via Beheer > Registratie aan. De trigger blokkeert nieuwe accounts
-- op databaseniveau, zodat het ook niet te omzeilen is door rechtstreeks de Supabase-API aan te
-- roepen. Let op: ook "Invite/Add user" in het Supabase-dashboard valt hieronder.
alter table site_content add column if not exists signups_open boolean not null default false;

create or replace function block_signups_when_closed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce((select signups_open from site_content where id = 'landing'), false) then
    raise exception 'Registreren is op dit moment gesloten.';
  end if;
  return new;
end;
$$;

drop trigger if exists block_signups_when_closed on auth.users;
create trigger block_signups_when_closed
  before insert on auth.users
  for each row execute function block_signups_when_closed();

-- 47. Uitnodigen: ook als registratie dicht staat mogen e-mailadressen op deze lijst zich nog
-- wel registreren. Alleen de beheerder beheert de lijst; de trigger uit sectie 46 kijkt erin.
create table if not exists invited_emails (
  email text primary key,
  invited_at timestamptz not null default now()
);

alter table invited_emails enable row level security;

create policy "alleen beheerder beheert uitnodigingen" on invited_emails
  for all
  using (exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true))
  with check (exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true));

create or replace function block_signups_when_closed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce((select signups_open from site_content where id = 'landing'), false)
     and not exists (select 1 from invited_emails where email = lower(new.email)) then
    raise exception 'Registreren is alleen mogelijk met een uitnodiging.';
  end if;
  return new;
end;
$$;

-- 48. Foutlog: fouten uit de app (server en browser) komen hier terecht, zodat de beheerder ze kan
-- zien zonder dat een gebruiker ze hoeft te melden. Schrijven gaat via de service-role-sleutel
-- (negeert RLS); alleen de beheerder mag lezen en wissen.
create table if not exists error_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null check (source in ('server', 'client')),
  path text,
  message text not null,
  digest text
);

create index if not exists error_log_created_at_idx on error_log (created_at desc);

alter table error_log enable row level security;

create policy "alleen beheerder leest de foutlog" on error_log
  for select using (exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true));

create policy "alleen beheerder wist de foutlog" on error_log
  for delete using (exists (select 1 from house_settings where house_settings.user_id = auth.uid() and house_settings.is_admin = true));

-- 49. Huishouden delen met een partner (maximaal 2 personen). De gegevens blijven gewoon van de
-- "eigenaar" (zijn user_id staat in alle rijen); een gekoppeld account (de partner) leest en schrijft
-- dezelfde rijen. household_owner() geeft voor een partner de eigenaar terug, voor iedereen anders
-- zichzelf. Voor accounts zonder partner verandert er daardoor niets.
create table if not exists household_members (
  member_id uuid primary key references auth.users (id) on delete cascade,
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (member_id <> owner_id)
);

alter table household_members enable row level security;

-- Alleen lezen voor de twee betrokkenen; koppelen/ontkoppelen kan alleen de beheerder via de app.
drop policy if exists "eigen koppeling zichtbaar" on household_members;
create policy "eigen koppeling zichtbaar" on household_members
  for select using (member_id = auth.uid() or owner_id = auth.uid());

create or replace function check_household_member()
returns trigger
language plpgsql
as $$
begin
  if exists (select 1 from household_members where member_id = new.owner_id) then
    raise exception 'Dit account is zelf al partner van een ander huishouden.';
  end if;
  if exists (select 1 from household_members where owner_id = new.member_id) then
    raise exception 'Dit account heeft zelf al een partner.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_household_member on household_members;
create trigger check_household_member
  before insert on household_members
  for each row execute function check_household_member();

create or replace function household_owner()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select owner_id from household_members where member_id = auth.uid()), auth.uid());
$$;

-- Gedeelde instellingen van het huishouden (de rest van house_settings blijft persoonlijk).
create table if not exists household_settings (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  move_in_date date,
  overview_photo_path text,
  bouwdepot_totaal numeric,
  vuilnis_bagid text,
  vuilnis_adres text,
  updated_at timestamptz not null default now()
);

alter table household_settings enable row level security;

drop policy if exists "huishoudinstellingen" on household_settings;
create policy "huishoudinstellingen" on household_settings
  for all
  using (owner_id = (select household_owner()))
  with check (owner_id = (select household_owner()));

insert into household_settings (owner_id, move_in_date, overview_photo_path, bouwdepot_totaal, vuilnis_bagid, vuilnis_adres)
select user_id, move_in_date, overview_photo_path, bouwdepot_totaal, vuilnis_bagid, vuilnis_adres
from house_settings
on conflict (owner_id) do nothing;

-- Alle gedeelde tabellen: toegang via het huishouden i.p.v. alleen het eigen account.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'budget_sections', 'budget_items', 'build_costs', 'unexpected_costs', 'extra_income', 'gifts',
    'savings_goals', 'savings_buckets', 'savings_bucket_entries', 'household_split', 'shared_expenses',
    'purchases', 'planning_tasks', 'maintenance_tasks', 'shopping_items', 'contractors', 'documents',
    'photos', 'inspirations'
  ] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on %I', p.policyname, t);
    end loop;
    execute format(
      'create policy "huishouden" on %I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('alter table %I alter column user_id set default household_owner()', t);
  end loop;
end $$;

-- Bestanden: de map is het id van de eigenaar, ook voor uploads van de partner.
drop policy if exists "eigen fotobestanden" on storage.objects;
create policy "eigen fotobestanden" on storage.objects
  for all using (bucket_id = 'bouwfotos' and (storage.foldername(name))[1] = (select household_owner())::text)
  with check (bucket_id = 'bouwfotos' and (storage.foldername(name))[1] = (select household_owner())::text);

drop policy if exists "eigen documentbestanden" on storage.objects;
create policy "eigen documentbestanden" on storage.objects
  for all using (bucket_id = 'documenten' and (storage.foldername(name))[1] = (select household_owner())::text)
  with check (bucket_id = 'documenten' and (storage.foldername(name))[1] = (select household_owner())::text);

drop policy if exists "eigen inspiratiebestanden" on storage.objects;
create policy "eigen inspiratiebestanden" on storage.objects
  for all using (bucket_id = 'inspiratie' and (storage.foldername(name))[1] = (select household_owner())::text)
  with check (bucket_id = 'inspiratie' and (storage.foldername(name))[1] = (select household_owner())::text);

drop policy if exists "eigen overzichtfoto" on storage.objects;
create policy "eigen overzichtfoto" on storage.objects
  for all using (bucket_id = 'overzicht' and (storage.foldername(name))[1] = (select household_owner())::text)
  with check (bucket_id = 'overzicht' and (storage.foldername(name))[1] = (select household_owner())::text);

-- 50. Gedeelde uitgaven: naast gewone uitgaven nu ook "verrekeningen" (terugbetalingen tussen de twee
-- personen), zodat je kunt afrekenen en het saldo weer op nul komt.
alter table shared_expenses add column if not exists kind text not null default 'uitgave';
alter table shared_expenses drop constraint if exists shared_expenses_kind_check;
alter table shared_expenses add constraint shared_expenses_kind_check check (kind in ('uitgave', 'verrekening'));

-- 51. Bankafschriften inlezen: transacties (positief = inkomsten, negatief = uitgaven) en regels die
-- een tegenpartij automatisch indelen. Gedeeld binnen het huishouden, net als de andere gegevens.
create table if not exists bank_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  date date not null,
  amount numeric(12, 2) not null,
  counterparty text,
  description text,
  hash text not null,
  status text not null default 'nieuw' check (status in ('nieuw', 'vast', 'onvoorzien', 'genegeerd')),
  section_id uuid references budget_sections (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, hash)
);

create index if not exists bank_transactions_user_date_idx on bank_transactions (user_id, date desc);

alter table bank_transactions enable row level security;

drop policy if exists "huishouden" on bank_transactions;
create policy "huishouden" on bank_transactions
  for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()));

create table if not exists bank_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  pattern text not null,
  status text not null check (status in ('vast', 'onvoorzien', 'genegeerd')),
  section_id uuid references budget_sections (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, pattern)
);

alter table bank_rules enable row level security;

drop policy if exists "huishouden" on bank_rules;
create policy "huishouden" on bank_rules
  for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()));

-- 52. Hoofdposten (Vast budget) in een zelf gekozen volgorde. De bestaande volgorde (op aanmaakdatum)
-- wordt per huishouden en per soort (inkomsten/uitgaven) als startpunt overgenomen.
alter table budget_sections add column if not exists sort_order integer not null default 0;

with ranked as (
  select id, row_number() over (partition by user_id, type order by created_at, id) - 1 as rn
  from budget_sections
)
update budget_sections s set sort_order = r.rn from ranked r where s.id = r.id;

-- 53. Standaard hoofdposten voor iedereen: de hoofdposten (zonder posten) van het beheerdersaccount
-- zijn de startset. Een nieuw account krijgt ze automatisch; bestaande accounts krijgen de ontbrekende
-- erbij (er wordt niets verwijderd of gewijzigd). De startset is een momentopname: wil je hem later
-- bijwerken, draai dan de "delete from" + "insert into budget_section_template" hieronder opnieuw.
create table if not exists budget_section_template (
  label text not null,
  type text not null check (type in ('inkomsten', 'uitgaven')),
  role text not null default 'normaal' check (role in ('normaal', 'sparen', 'wonen')),
  sort_order integer not null default 0,
  primary key (label, type)
);

-- Alleen de database zelf (de registratie-trigger) leest dit; gebruikers hebben er geen toegang toe.
alter table budget_section_template enable row level security;

delete from budget_section_template;
insert into budget_section_template (label, type, role, sort_order)
select label, type, role, sort_order
from budget_sections
where user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');

create or replace function public.seed_default_budget_items()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.budget_section_template) then
    insert into public.budget_sections (user_id, label, type, role, sort_order)
    select new.id, label, type, role, sort_order from public.budget_section_template;
  else
    insert into public.budget_sections (user_id, label, type, role, sort_order)
    values
      (new.id, 'Inkomen', 'inkomsten', 'normaal', 0),
      (new.id, 'Sparen', 'uitgaven', 'sparen', 0),
      (new.id, 'Huishouden', 'uitgaven', 'normaal', 1),
      (new.id, 'Wonen', 'uitgaven', 'wonen', 2),
      (new.id, 'Vervoer', 'uitgaven', 'normaal', 3),
      (new.id, 'Verzekeringen', 'uitgaven', 'normaal', 4),
      (new.id, 'Persoonlijk', 'uitgaven', 'normaal', 5);
  end if;
  return new;
end;
$$;

-- Bestaande huishoudens (niet het beheerdersaccount en niet gekoppelde partners): ontbrekende hoofdposten toevoegen.
insert into budget_sections (user_id, label, type, role, sort_order)
select
  u.id,
  t.label,
  t.type,
  t.role,
  t.sort_order + coalesce(
    (select max(s.sort_order) + 1 from budget_sections s where s.user_id = u.id and s.type = t.type),
    0
  )
from auth.users u
cross join budget_section_template t
where u.email <> 'renskeroovers7@gmail.com'
  and not exists (select 1 from household_members m where m.member_id = u.id)
  and not exists (
    select 1 from budget_sections s where s.user_id = u.id and s.label = t.label and s.type = t.type
  );

-- 54. Gedeelde agenda: afspraken van het huishouden, voor "samen" of voor een van de twee personen,
-- eventueel meerdaags of terugkerend (wekelijks, maandelijks, jaarlijks).
create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  title text not null,
  date date not null,
  end_date date,
  all_day boolean not null default true,
  start_time time,
  end_time time,
  for_whom text not null default 'samen' check (for_whom in ('samen', 'person1', 'person2')),
  repeat text not null default 'geen' check (repeat in ('geen', 'wekelijks', 'maandelijks', 'jaarlijks')),
  repeat_until date,
  note text,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= date),
  check (repeat_until is null or repeat_until >= date)
);

create index if not exists calendar_events_user_date_idx on calendar_events (user_id, date);

alter table calendar_events enable row level security;

drop policy if exists "huishouden" on calendar_events;
create policy "huishouden" on calendar_events
  for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()));

-- 55. Agenda-link: een geheime link waarmee het huishouden de Stekkie-agenda kan toevoegen aan de agenda
-- op de telefoon (iCloud/iPhone), Google Agenda of Outlook. Het token staat bij de gedeelde
-- huishoudinstellingen; wie het token kent kan de agenda (alleen lezen) ophalen.
alter table household_settings add column if not exists agenda_token text;

create unique index if not exists household_settings_agenda_token_idx
  on household_settings (agenda_token)
  where agenda_token is not null;

-- 56. Andere agenda's tonen in Stekkie (alleen lezen): de agenda-link van iCloud, Google Agenda of Outlook.
-- De link zelf is geheim en wordt nooit in de pagina getoond; alleen de naam en de aanbieder.
create table if not exists calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table calendar_feeds enable row level security;

drop policy if exists "huishouden" on calendar_feeds;
create policy "huishouden" on calendar_feeds
  for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()));

-- 57. Kinderaccounts: een kind krijgt een eigen inlog (gebruikersnaam + wachtwoord, door de ouder
-- aangemaakt) en een eigen speelse omgeving met zakgeld, bijbaan, sparen, spaarpotjes, verjaardagen,
-- abonnementen en een agenda. De ouders van het huishouden zien alles van het kind en keuren
-- bijverdiensten en spaardoelen goed. Het kind ziet NIETS van de gegevens van het huishouden, behalve
-- de afspraken die de ouders expliciet voor kinderen zichtbaar maken (calendar_events.kids_can_see).
-- Er gaat geen echt geld over: het is een overzicht.
create table if not exists kid_profiles (
  kid_id uuid primary key references auth.users (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  username text not null,
  auth_email text not null,
  emoji text not null default '🦊',
  color text not null default 'oranje',
  allowance_amount numeric check (allowance_amount is null or allowance_amount >= 0),
  allowance_period text not null default 'week' check (allowance_period in ('week', 'maand')),
  created_at timestamptz not null default now()
);

create unique index if not exists kid_profiles_username_idx on kid_profiles (lower(username));
create index if not exists kid_profiles_owner_idx on kid_profiles (owner_id);

-- Is dit kind van mijn huishouden? (Voor een kind zelf is household_owner() het eigen id: nooit waar.)
create or replace function is_my_kid(k uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from kid_profiles where kid_id = k and owner_id = household_owner());
$$;

-- Voor een kindaccount: het huishouden (eigenaar) waar het bij hoort. Anders null.
create or replace function kid_owner()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select owner_id from kid_profiles where kid_id = auth.uid();
$$;

alter table kid_profiles enable row level security;

-- Aanmaken en verwijderen gaat alleen via de app (service-role); ouders mogen zakgeld-instellingen en
-- uiterlijk wijzigen, het kind mag zijn eigen profiel alleen lezen.
drop policy if exists "kind en ouders lezen" on kid_profiles;
create policy "kind en ouders lezen" on kid_profiles
  for select using (kid_id = auth.uid() or owner_id = (select household_owner()));

drop policy if exists "ouders wijzigen" on kid_profiles;
create policy "ouders wijzigen" on kid_profiles
  for update using (owner_id = (select household_owner())) with check (owner_id = (select household_owner()));

-- Geldboekje: positief = erbij, negatief = eraf. Wat een kind zelf erbij zet (bijbaan, cadeau) wacht op
-- goedkeuring van de ouders; een uitgave telt direct. Zakgeld en correcties zijn alleen voor ouders.
create table if not exists kid_transactions (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  date date not null default current_date,
  amount numeric not null check (amount <> 0 and abs(amount) < 100000),
  kind text not null check (kind in ('zakgeld', 'bijbaan', 'cadeau', 'uitgave', 'correctie')),
  note text,
  hours numeric check (hours is null or hours > 0),
  status text not null default 'goedgekeurd' check (status in ('in_afwachting', 'goedgekeurd', 'afgewezen')),
  created_at timestamptz not null default now(),
  check (
    (kind in ('zakgeld', 'bijbaan', 'cadeau') and amount > 0)
    or (kind = 'uitgave' and amount < 0)
    or kind = 'correctie'
  )
);

create index if not exists kid_transactions_kid_date_idx on kid_transactions (kid_id, date desc);

-- Spaarpotjes: "Wat wil ik kopen, wat heb ik ervoor nodig en wanneer?". Een kind stelt een doel voor
-- (status voorstel); de ouders maken het actief. Pas daarna kan er geld in.
create table if not exists kid_goals (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  name text not null,
  emoji text not null default '🎯',
  target_amount numeric not null check (target_amount > 0 and target_amount < 100000),
  needed_by date,
  needs text,
  status text not null default 'voorstel' check (status in ('voorstel', 'actief', 'gekocht', 'afgewezen')),
  created_at timestamptz not null default now(),
  unique (id, kid_id)
);

-- Geld in (positief) of uit (negatief) een spaarpotje. Vrij geld = goedgekeurd saldo min alles in potjes.
create table if not exists kid_goal_deposits (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  goal_id uuid not null,
  date date not null default current_date,
  amount numeric not null check (amount <> 0 and abs(amount) < 100000),
  created_at timestamptz not null default now(),
  foreign key (goal_id, kid_id) references kid_goals (id, kid_id) on delete cascade
);

create table if not exists kid_subscriptions (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  name text not null,
  emoji text not null default '📱',
  amount numeric not null check (amount >= 0 and amount < 100000),
  period text not null default 'maand' check (period in ('week', 'maand', 'jaar')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists kid_birthdays (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  name text not null,
  birth_month smallint not null check (birth_month between 1 and 12),
  birth_day smallint not null check (birth_day between 1 and 31),
  birth_year smallint check (birth_year is null or birth_year between 1900 and 2100),
  gift_idea text,
  budget numeric check (budget is null or (budget >= 0 and budget < 100000)),
  created_at timestamptz not null default now()
);

-- Afspraken van het kind. Met "shared" tonen ze ook in de gedeelde agenda van de ouders.
create table if not exists kid_events (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references kid_profiles (kid_id) on delete cascade,
  title text not null,
  date date not null,
  end_date date,
  all_day boolean not null default true,
  start_time time,
  end_time time,
  note text,
  shared boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= date)
);

create index if not exists kid_events_kid_date_idx on kid_events (kid_id, date);

-- Toegang: ouders (huishouden) mogen alles van hun kinderen; het kind alleen het eigen deel.
do $$
declare
  t text;
begin
  foreach t in array array[
    'kid_transactions', 'kid_goals', 'kid_goal_deposits', 'kid_subscriptions', 'kid_birthdays', 'kid_events'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "ouders" on %I', t);
    execute format(
      'create policy "ouders" on %I for all using ((select is_my_kid(kid_id))) with check ((select is_my_kid(kid_id)))',
      t
    );
    execute format('drop policy if exists "kind leest" on %I', t);
    execute format('create policy "kind leest" on %I for select using (kid_id = auth.uid())', t);
  end loop;
end $$;

-- Wat een kind zelf mag toevoegen/wijzigen (de triggers hieronder bewaken de rest).
drop policy if exists "kind voegt toe" on kid_transactions;
create policy "kind voegt toe" on kid_transactions for insert with check (kid_id = auth.uid());
drop policy if exists "kind trekt aanvraag in" on kid_transactions;
create policy "kind trekt aanvraag in" on kid_transactions
  for delete using (kid_id = auth.uid() and status = 'in_afwachting');

drop policy if exists "kind voegt toe" on kid_goals;
create policy "kind voegt toe" on kid_goals for insert with check (kid_id = auth.uid());
drop policy if exists "kind wijzigt" on kid_goals;
create policy "kind wijzigt" on kid_goals for update using (kid_id = auth.uid()) with check (kid_id = auth.uid());
drop policy if exists "kind verwijdert" on kid_goals;
create policy "kind verwijdert" on kid_goals for delete using (kid_id = auth.uid());

drop policy if exists "kind voegt toe" on kid_goal_deposits;
create policy "kind voegt toe" on kid_goal_deposits for insert with check (kid_id = auth.uid());

do $$
declare
  t text;
begin
  foreach t in array array['kid_subscriptions', 'kid_birthdays', 'kid_events'] loop
    execute format('drop policy if exists "kind beheert" on %I', t);
    execute format(
      'create policy "kind beheert" on %I for all using (kid_id = auth.uid()) with check (kid_id = auth.uid())',
      t
    );
  end loop;
end $$;

-- Een kind mag geen zakgeld of correcties boeken, en een bijverdienste telt pas na goedkeuring.
create or replace function kid_transaction_guard()
returns trigger
language plpgsql
as $$
declare
  free numeric;
begin
  if auth.uid() is not null and auth.uid() = new.kid_id then
    if new.kind in ('zakgeld', 'correctie') then
      raise exception 'Dit kunnen alleen je ouders doen.';
    end if;
    new.status := case when new.amount > 0 then 'in_afwachting' else 'goedgekeurd' end;
    if new.amount < 0 then
      select coalesce((select sum(amount) from kid_transactions where kid_id = new.kid_id and status = 'goedgekeurd'), 0)
           - coalesce((select sum(amount) from kid_goal_deposits where kid_id = new.kid_id), 0)
        into free;
      if free + new.amount < 0 then
        raise exception 'Zoveel geld heb je niet vrij.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists kid_transaction_guard on kid_transactions;
create trigger kid_transaction_guard
  before insert on kid_transactions
  for each row execute function kid_transaction_guard();

-- Een kind kan de status van een spaardoel niet zelf wijzigen; een ander doelbedrag bij een actief doel
-- moet opnieuw door de ouders worden goedgekeurd.
create or replace function kid_goal_guard()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and auth.uid() = new.kid_id then
    if tg_op = 'INSERT' then
      new.status := 'voorstel';
    else
      new.status := old.status;
      if old.status = 'actief' and new.target_amount is distinct from old.target_amount then
        new.status := 'voorstel';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists kid_goal_guard on kid_goals;
create trigger kid_goal_guard
  before insert or update on kid_goals
  for each row execute function kid_goal_guard();

-- Geld in een spaarpotje kan alleen in een goedgekeurd doel en niet meer dan er vrij is; geld eruit
-- niet meer dan erin zit.
create or replace function kid_deposit_guard()
returns trigger
language plpgsql
as $$
declare
  goal_status text;
  free numeric;
  saved numeric;
begin
  select status into goal_status from kid_goals where id = new.goal_id and kid_id = new.kid_id;
  if goal_status is null then
    raise exception 'Dit spaarpotje bestaat niet.';
  end if;

  if new.amount > 0 then
    if goal_status <> 'actief' then
      raise exception 'Dit spaarpotje is nog niet goedgekeurd.';
    end if;
    select coalesce((select sum(amount) from kid_transactions where kid_id = new.kid_id and status = 'goedgekeurd'), 0)
         - coalesce((select sum(amount) from kid_goal_deposits where kid_id = new.kid_id), 0)
      into free;
    if new.amount > free then
      raise exception 'Zoveel geld heb je niet vrij.';
    end if;
  else
    select coalesce(sum(amount), 0) into saved from kid_goal_deposits where goal_id = new.goal_id;
    if -new.amount > saved then
      raise exception 'Zoveel zit er niet in dit spaarpotje.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists kid_deposit_guard on kid_goal_deposits;
create trigger kid_deposit_guard
  before insert on kid_goal_deposits
  for each row execute function kid_deposit_guard();

-- Afspraken van de ouders die kinderen mogen zien (de ouders kiezen dat per afspraak).
alter table calendar_events add column if not exists kids_can_see boolean not null default false;

drop policy if exists "kinderen lezen gedeelde afspraken" on calendar_events;
create policy "kinderen lezen gedeelde afspraken" on calendar_events
  for select using (kids_can_see and user_id = (select kid_owner()));

-- 58. Uitgaven per post: een bankregel, de indelingsregel voor een tegenpartij of een overige uitgave kan naast de hoofdpost ook
-- aan een post uit Vast budget gekoppeld worden, zodat het maandoverzicht per post laat zien of je goed begroot hebt.
-- Wordt de post verwijderd, dan blijft de uitgave bij de hoofdpost staan.
alter table bank_transactions add column if not exists item_id uuid references budget_items (id) on delete set null;
alter table bank_rules add column if not exists item_id uuid references budget_items (id) on delete set null;
alter table unexpected_costs add column if not exists item_id uuid references budget_items (id) on delete set null;

-- 59. Noodmap: alles wat een partner of vertrouwd persoon moet weten als jij er even niet bent. De gegevens
-- staan per huishouden (net als de rest); gevoelige velden (BSN, IBAN, medisch, wensen) zijn door de app
-- versleuteld voordat ze hier komen. Vertrouwde personen krijgen een eigen inlog waarmee ze alleen mogen
-- lezen, en alleen de hoofdstukken die de ouder voor hen aanvinkt.
create table if not exists noodmap_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  chapter text not null,
  block text not null,
  position integer not null default 0,
  fields jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists noodmap_items_user_chapter_idx on noodmap_items (user_id, chapter);

create table if not exists noodmap_viewers (
  viewer_id uuid primary key references auth.users (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  relation text,
  username text not null,
  auth_email text not null,
  chapters text[] not null default '{}',
  created_at timestamptz not null default now()
);

create unique index if not exists noodmap_viewers_username_idx on noodmap_viewers (lower(username));
create index if not exists noodmap_viewers_owner_idx on noodmap_viewers (owner_id);

-- Voor een vertrouwd persoon: bij welk huishouden hoort het en welke hoofdstukken mag het lezen.
create or replace function viewer_owner()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select owner_id from noodmap_viewers where viewer_id = auth.uid();
$$;

create or replace function viewer_chapters()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select chapters from noodmap_viewers where viewer_id = auth.uid()), '{}');
$$;

alter table noodmap_items enable row level security;

drop policy if exists "huishouden" on noodmap_items;
create policy "huishouden" on noodmap_items
  for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()));

drop policy if exists "vertrouwde personen lezen" on noodmap_items;
create policy "vertrouwde personen lezen" on noodmap_items
  for select using (user_id = (select viewer_owner()) and chapter = any (viewer_chapters()));

alter table noodmap_viewers enable row level security;

drop policy if exists "eigen koppeling en ouders lezen" on noodmap_viewers;
create policy "eigen koppeling en ouders lezen" on noodmap_viewers
  for select using (viewer_id = auth.uid() or owner_id = (select household_owner()));

-- Ouders mogen de hoofdstukken en naam wijzigen; aanmaken en verwijderen gaat via de app (service-role).
drop policy if exists "ouders wijzigen" on noodmap_viewers;
create policy "ouders wijzigen" on noodmap_viewers
  for update using (owner_id = (select household_owner())) with check (owner_id = (select household_owner()));

-- 60. Posten die alleen in bepaalde maanden tellen (bijv. kinderbijslag: elk kwartaal het hele bedrag, op de
-- 1e van januari, april, juli en oktober). Zonder maanden wordt het bedrag zoals altijd omgerekend naar een
-- maandgemiddelde.
alter table budget_items add column if not exists months smallint[];

-- 61. Huishoudboekje: aankopen die je meteen noteert (boodschappen, kleding, ...) staan in dezelfde tabel als de
-- overige uitgaven, met een soort. 'overig' = eenmalig buiten het budget (de pagina Overige uitgaven), 'boekje' =
-- een gewone aankoop uit het huishoudboekje. Beide tellen mee in de maandoverzichten.
alter table unexpected_costs add column if not exists kind text not null default 'overig' check (kind in ('overig', 'boekje'));

-- 62. Een vaste dag voor vaste lasten en inkomsten (huur op de 1e, zorgverzekering op de 25e, ...). Stekkie vinkt
-- zo'n post in het Huishoudboekje vanzelf aan als betaald zodra die dag is geweest, en bevestigt het zodra er een
-- ingelezen bankregel bij de post staat. Alleen voor maandelijkse posten en posten met vaste maanden.
alter table budget_items add column if not exists pay_day smallint check (pay_day between 1 and 31);

-- 63. "Wat is normaal?" onthoudt je huishouden (wie er wonen, het type woning, enz.), zodat jullie het één keer
-- invullen en het voor allebei klopt.
alter table household_settings add column if not exists rekenhulp jsonb;

-- 64. Uploads: ook de opslag zelf weigert bestanden groter dan 25 MB, onafhankelijk van de app.
update storage.buckets set file_size_limit = 26214400
where id in ('bouwfotos', 'documenten', 'inspiratie', 'overzicht');

-- 65. Tweestapsverificatie ook in de database afdwingen. De app stuurt iemand zonder code naar het codescherm, maar
-- met alleen een gestolen wachtwoord zou je nog rechtstreeks de Supabase-API kunnen aanroepen. Daarom krijgt elke
-- tabel (en de bestandsopslag) een beperkende regel: wie tweestapsverificatie heeft ingesteld, ziet pas gegevens
-- nadat de code is ingevuld (niveau aal2). Wie het niet heeft ingesteld (zoals kinderen en vertrouwde personen),
-- merkt er niets van. De landingspagina (site_content) blijft voor iedereen leesbaar.
create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'
    );
$$;

do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and rowsecurity and tablename <> 'site_content'
  loop
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

drop policy if exists "tweestaps vereist" on storage.objects;
create policy "tweestaps vereist" on storage.objects
  as restrictive for all to authenticated
  using (bucket_id = 'site-content' or (select public.mfa_satisfied()))
  with check (bucket_id = 'site-content' or (select public.mfa_satisfied()));

-- 66. Contracten (met einddatum en opzegtermijn, voor herinneringen), een boodschappenlijst naast de bouwmarktlijst,
-- en taken in huis. Alles gedeeld binnen het huishouden, met de tweestaps-regel van 65 erbij.
create table if not exists contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  name text not null,
  provider text,
  category text not null default 'overig',
  monthly_cost numeric(10, 2) check (monthly_cost is null or monthly_cost >= 0),
  end_date date,
  notice_days integer not null default 30 check (notice_days between 0 and 365),
  auto_renews boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists household_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  title text not null,
  assignee text not null default 'samen' check (assignee in ('samen', 'person1', 'person2')),
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table shopping_items add column if not exists list text not null default 'bouwmarkt' check (list in ('bouwmarkt', 'boodschappen'));

do $$
declare
  t text;
begin
  foreach t in array array['contracts', 'household_tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "huishouden" on public.%I', t);
    execute format(
      'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

-- 67. De dag waarop de maand van het huishouden begint (standaard de 1e). Wie zijn inkomen rond de 20e krijgt, kan de
-- maand laten lopen van de 20e tot en met de 19e van de volgende maand. Gedeeld binnen het huishouden.
alter table household_settings add column if not exists month_start_day smallint not null default 1 check (month_start_day between 1 and 28);

-- 68. Een bonnetje of garantiebewijs bij een contract of garantie, welke meldingen je wilt krijgen, en een
-- maaltijdplanner (een maaltijd per dag, met de ingrediënten die je op de boodschappenlijst kunt zetten).
alter table contracts add column if not exists receipt_path text;
alter table household_settings add column if not exists muted_reminders text[] not null default '{}';

create table if not exists meal_plan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  date date not null,
  meal text not null,
  ingredients text,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

do $$
declare
  t text;
begin
  foreach t in array array['meal_plan'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "huishouden" on public.%I', t);
    execute format(
      'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

-- 69. Onthouden of iemand al heeft gekozen welke onderdelen van Stekkie hij wil gebruiken (Beheer > Wat wil je gebruiken?).
alter table house_settings add column if not exists modules_chosen boolean not null default false;

-- 70. Een streefdatum bij een spaarpotje: Stekkie rekent dan uit wat je per maand opzij moet zetten.
alter table savings_buckets add column if not exists target_date date;

-- 71. Verjaardagen met cadeaubudget, meterstanden voor energie en water, en uitgaven markeren als aftrekbaar voor de
-- belastingaangifte (zorgkosten, giften, studiekosten).
alter table unexpected_costs add column if not exists deductible text check (deductible in ('zorg', 'gift', 'studie', 'overig'));

create table if not exists birthdays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  name text not null,
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  birth_year smallint check (birth_year between 1900 and 2100),
  gift_budget numeric(10, 2) check (gift_budget is null or gift_budget >= 0),
  gift_idea text,
  created_at timestamptz not null default now()
);

create table if not exists meter_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  date date not null,
  kind text not null check (kind in ('stroom', 'gas', 'water')),
  reading numeric(12, 2) not null check (reading >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, kind, date)
);

do $$
declare
  t text;
begin
  foreach t in array array['birthdays', 'meter_readings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "huishouden" on public.%I', t);
    execute format(
      'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

-- 72. Welke blokken je op Overzicht ziet en in welke volgorde (per account, Beheer > Overzicht aanpassen).
alter table house_settings add column if not exists overview_layout jsonb;

-- 73. Toegangscode beter beschermen: de hash, het aantal foute pogingen en de wachttijd mogen niet meer via de gewone
-- gebruikerssessie te wijzigen zijn. Anders kan iemand met je ontgrendelde telefoon het slot via de database uitzetten.
-- De app leest en schrijft deze velden voortaan via de server (service-sleutel, auth.uid() is daar leeg).
create or replace function protect_house_settings_lock()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      new.lock_code_hash := null;
      new.lock_failed_attempts := 0;
      new.lock_locked_until := null;
    else
      new.lock_code_hash := old.lock_code_hash;
      new.lock_failed_attempts := old.lock_failed_attempts;
      new.lock_locked_until := old.lock_locked_until;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_house_settings_lock on house_settings;
create trigger protect_house_settings_lock
  before insert or update on house_settings
  for each row execute function protect_house_settings_lock();

-- 74. Auto: per auto kenteken, APK, verzekering en wegenbelasting, plus een onderhoudslog.
create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  license_plate text check (license_plate is null or char_length(license_plate) <= 12),
  apk_date date,
  insurer text,
  insurance_renewal date,
  road_tax numeric(10, 2) check (road_tax is null or road_tax >= 0),
  notes text,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists vehicle_maintenance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  vehicle_id uuid not null,
  date date not null,
  description text not null check (char_length(description) between 1 and 200),
  mileage integer check (mileage is null or mileage >= 0),
  amount numeric(10, 2) check (amount is null or amount >= 0),
  created_at timestamptz not null default now(),
  -- Onderhoud hoort altijd bij een auto van hetzelfde huishouden.
  foreign key (vehicle_id, user_id) references vehicles (id, user_id) on delete cascade
);

create index if not exists vehicle_maintenance_vehicle_idx on vehicle_maintenance (vehicle_id);

do $$
declare
  t text;
begin
  foreach t in array array['vehicles', 'vehicle_maintenance'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "huishouden" on public.%I', t);
    execute format(
      'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

-- 75. Documenten in mappen, zoals de Verkenner van Windows: mappen (ook mappen in mappen) en per document de map waar het in staat.
create table if not exists document_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  parent_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  -- Een submap hoort altijd bij een map van hetzelfde huishouden; map weg = submappen weg.
  foreign key (parent_id, user_id) references document_folders (id, user_id) on delete cascade
);

create index if not exists document_folders_parent_idx on document_folders (parent_id);

alter table documents add column if not exists folder_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'documents_folder_fk') then
    -- Wordt een map toch verwijderd terwijl er nog bestanden in staan, dan komen die bovenaan in Documenten terecht.
    alter table documents
      add constraint documents_folder_fk foreign key (folder_id, user_id)
      references document_folders (id, user_id) on delete set null (folder_id);
  end if;
end $$;

create index if not exists documents_folder_idx on documents (folder_id);

do $$
declare
  t text := 'document_folders';
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('drop policy if exists "huishouden" on public.%I', t);
  execute format(
    'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
    t
  );
  execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
  execute format(
    'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
    t
  );
end $$;

-- 76. Prullenbak voor Documenten: verwijderen zet een tijdstip in deleted_at i.p.v. de rij weg te gooien.
-- Een map en alles erin krijgen hetzelfde tijdstip, zodat terugzetten precies die inhoud terugbrengt.
alter table documents add column if not exists deleted_at timestamptz;
alter table document_folders add column if not exists deleted_at timestamptz;

create index if not exists documents_deleted_idx on documents (deleted_at) where deleted_at is not null;
create index if not exists document_folders_deleted_idx on document_folders (deleted_at) where deleted_at is not null;

-- 77. Weekmenu met budget: per huishouden een supermarkt en weekbudget voor de maaltijden, en per maaltijd de
-- gekozen producten met prijs (uit het open prijzenbestand van Checkjebon). `ingredients` blijft de namen bevatten.
alter table household_settings add column if not exists meal_store text;
alter table household_settings add column if not exists meal_budget numeric(8, 2) check (meal_budget is null or meal_budget >= 0);
alter table meal_plan add column if not exists items jsonb;

-- 78. Receptenboek: eigen recepten (via een link ingelezen of zelf ingevuld) met labels, en per huishouden de
-- wensen en allergieën waarmee Stekkie een weekmenu voorstelt.
create table if not exists recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  url text,
  servings int check (servings is null or servings between 1 and 50),
  ingredients jsonb not null default '[]',
  labels text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table household_settings add column if not exists meal_wishes text[] not null default '{}';
alter table household_settings add column if not exists meal_allergies text[] not null default '{}';

do $$
declare
  t text := 'recipes';
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('drop policy if exists "huishouden" on public.%I', t);
  execute format(
    'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
    t
  );
  execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
  execute format(
    'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
    t
  );
end $$;

-- 79. Aantal personen: voor hoeveel mensen het huishouden kookt. Recepten worden daarnaar omgerekend, en het
-- weekmenu koopt de producten zo vaak als nodig.
alter table household_settings add column if not exists meal_people int check (meal_people is null or meal_people between 1 and 20);

-- 80. Buffer in Vast budget: een hoofdpost kan de soort 'buffer' hebben. Die staat onder een eigen kopje en telt niet
-- mee in de echte uitgaven, wel in het overschot.
alter table budget_sections drop constraint if exists budget_sections_role_check;
alter table budget_sections add constraint budget_sections_role_check check (role in ('normaal', 'sparen', 'wonen', 'buffer'));
alter table budget_section_template drop constraint if exists budget_section_template_role_check;
alter table budget_section_template add constraint budget_section_template_role_check check (role in ('normaal', 'sparen', 'wonen', 'buffer'));

-- Heb je al een hoofdpost die precies "Buffer" heet, dan wordt dat het kopje. Anders komt er een lege bij.
update budget_sections set role = 'buffer'
where type = 'uitgaven' and role = 'normaal' and lower(btrim(label)) = 'buffer'
  and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');

insert into budget_sections (user_id, label, type, role, sort_order)
select u.id, 'Buffer', 'uitgaven', 'buffer',
  coalesce((select max(s.sort_order) + 1 from budget_sections s where s.user_id = u.id and s.type = 'uitgaven'), 0)
from auth.users u
where u.email = 'renskeroovers7@gmail.com'
  and not exists (select 1 from budget_sections s where s.user_id = u.id and s.role = 'buffer');

-- 81. Vast budget: posten in een zelf gekozen volgorde (slepen). Leeg = nog nooit versleept, dan onderaan op aanmaakdatum.
alter table budget_items add column if not exists sort_order integer;

-- 82. Onderhoud in Vast budget: een eigen kopje met totaal, naast de echte uitgaven en de buffer.
alter table budget_sections drop constraint if exists budget_sections_role_check;
alter table budget_sections add constraint budget_sections_role_check check (role in ('normaal', 'sparen', 'wonen', 'onderhoud', 'buffer'));
alter table budget_section_template drop constraint if exists budget_section_template_role_check;
alter table budget_section_template add constraint budget_section_template_role_check check (role in ('normaal', 'sparen', 'wonen', 'onderhoud', 'buffer'));

-- Heb je al een hoofdpost die precies "Onderhoud" heet, dan wordt dat het kopje. Anders komt er een lege bij.
update budget_sections set role = 'onderhoud'
where type = 'uitgaven' and role = 'normaal' and lower(btrim(label)) = 'onderhoud'
  and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');

insert into budget_sections (user_id, label, type, role, sort_order)
select u.id, 'Onderhoud', 'uitgaven', 'onderhoud',
  coalesce((select max(s.sort_order) + 1 from budget_sections s where s.user_id = u.id and s.type = 'uitgaven'), 0)
from auth.users u
where u.email = 'renskeroovers7@gmail.com'
  and not exists (select 1 from budget_sections s where s.user_id = u.id and s.role = 'onderhoud');

-- 83. Vast budget in kopjes: vaste lasten, reserveringen, onderhoud, onvoorzien (soort 'buffer') en sparen.
alter table budget_sections drop constraint if exists budget_sections_role_check;
alter table budget_sections add constraint budget_sections_role_check check (role in ('normaal', 'sparen', 'wonen', 'reservering', 'onderhoud', 'buffer'));
alter table budget_section_template drop constraint if exists budget_section_template_role_check;
alter table budget_section_template add constraint budget_section_template_role_check check (role in ('normaal', 'sparen', 'wonen', 'reservering', 'onderhoud', 'buffer'));

-- De hoofdpost Buffer heet voortaan Onvoorzien. De posten erin blijven staan.
update budget_sections set label = 'Onvoorzien'
where role = 'buffer' and lower(btrim(label)) = 'buffer' and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');

-- Een bestaande hoofdpost met reserveringen komt onder het nieuwe kopje. Is die er niet, dan komt er een lege bij.
update budget_sections set role = 'reservering'
where type = 'uitgaven' and role = 'normaal' and lower(btrim(label)) in ('reservering', 'reserveringen', 'reserveringsuitgaven')
  and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');

insert into budget_sections (user_id, label, type, role, sort_order)
select u.id, 'Reserveringen', 'uitgaven', 'reservering',
  coalesce((select max(s.sort_order) + 1 from budget_sections s where s.user_id = u.id and s.type = 'uitgaven'), 0)
from auth.users u
where u.email = 'renskeroovers7@gmail.com'
  and not exists (select 1 from budget_sections s where s.user_id = u.id and s.role = 'reservering');

insert into budget_sections (user_id, label, type, role, sort_order)
select u.id, 'Onderhoud', 'uitgaven', 'onderhoud',
  coalesce((select max(s.sort_order) + 1 from budget_sections s where s.user_id = u.id and s.type = 'uitgaven'), 0)
from auth.users u
where u.email = 'renskeroovers7@gmail.com'
  and not exists (select 1 from budget_sections s where s.user_id = u.id and s.role = 'onderhoud');

-- 84. Vast budget: per post een eigen categorie. Leeg = dezelfde als de hoofdpost ('buffer' heet op het scherm Onvoorzien).
alter table budget_items add column if not exists category text;
alter table budget_items drop constraint if exists budget_items_category_check;
alter table budget_items add constraint budget_items_category_check check (category is null or category in ('vast', 'reservering', 'onderhoud', 'buffer'));

-- 85. Potjes die meegroeien (Reserveringen, Onderhoud en Onvoorzien in Vast budget) en een back-up terugzetten.
-- reserve_pots: vanaf wanneer een potje wordt bijgehouden en met welk bedrag. reserve_entries: per afgelopen maand wat
-- er bij kwam (month gevuld), en wat je er zelf in of uit deed (month leeg).
create table if not exists reserve_pots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  category text not null check (category in ('reservering', 'onderhoud', 'buffer')),
  start_date date not null,
  started_at timestamptz not null default now(),
  start_amount numeric(12, 2) not null check (start_amount >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

create table if not exists reserve_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  category text not null check (category in ('reservering', 'onderhoud', 'buffer')),
  month text check (month ~ '^\d{4}-\d{2}$'),
  date date not null,
  amount numeric(12, 2) not null,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, category, month)
);

do $$
declare
  t text;
begin
  foreach t in array array['reserve_pots', 'reserve_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "huishouden" on public.%I', t);
    execute format(
      'create policy "huishouden" on public.%I for all using (user_id = (select household_owner())) with check (user_id = (select household_owner()))',
      t
    );
    execute format('drop policy if exists "tweestaps vereist" on public.%I', t);
    execute format(
      'create policy "tweestaps vereist" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t
    );
  end loop;
end $$;

-- Zet rijen uit een back-up terug voor één huishouden, in één keer: lukt er iets niet, dan verandert er niets.
-- Er wordt nooit iets verwijderd. p_overwrite: ook rijen die er nog zijn terugzetten naar hoe ze toen waren.
-- Alleen de server mag deze functie aanroepen (service_role), niet iemand die is ingelogd.
create or replace function public.restore_rows(p_owner uuid, p_tables jsonb, p_overwrite boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  part jsonb;
  t text;
  cols text;
  sets text;
  fk record;
  n integer;
  total integer := 0;
begin
  for part in select value from jsonb_array_elements(p_tables) loop
    t := part ->> 'table';
    if jsonb_array_length(part -> 'rows') = 0 then continue; end if;
    if (select count(*) from pg_catalog.pg_attribute a
        where a.attrelid = to_regclass(format('public.%I', t)) and a.attname in ('id', 'user_id') and not a.attisdropped) is distinct from 2 then
      raise exception 'Tabel % kan niet worden teruggezet.', t;
    end if;

    -- Alleen kolommen die toen al bestonden; nieuwere krijgen hun standaardwaarde.
    select string_agg(format('%I', a.attname), ', '), string_agg(format('%1$I = r.%1$I', a.attname), ', ') filter (where a.attname not in ('id', 'user_id'))
      into cols, sets
      from pg_catalog.pg_attribute a
      where a.attrelid = to_regclass(format('public.%I', t)) and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
        and (part -> 'rows' -> 0) ? a.attname;

    drop table if exists pg_temp.restore_tmp;
    execute format('create temp table restore_tmp on commit drop as select * from public.%I where false', t);
    execute format('insert into pg_temp.restore_tmp select * from jsonb_populate_recordset(null::public.%I, $1) x where x.user_id = $2', t) using part -> 'rows', p_owner;

    -- Verwijst een rij naar iets dat er niet meer is, dan vervalt de verwijzing, of de rij als hij er niet zonder kan.
    for fk in
      select k.confrelid::regclass::text as target, k.confrelid = k.conrelid as self, k.confdeltype = 'n' as can_clear,
        string_agg(format('x.%I is not null', a.attname), ' and ') as filled,
        string_agg(format('y.%I = x.%I', b.attname, a.attname), ' and ') as matches,
        string_agg(format('%I = null', a.attname), ', ') filter (where a.attname <> 'user_id') as clear
      from pg_catalog.pg_constraint k
      cross join lateral unnest(k.conkey, k.confkey) as c(from_col, to_col)
      join pg_catalog.pg_attribute a on a.attrelid = k.conrelid and a.attnum = c.from_col
      join pg_catalog.pg_attribute b on b.attrelid = k.confrelid and b.attnum = c.to_col
      where k.contype = 'f' and k.conrelid = to_regclass(format('public.%I', t)) and k.confrelid <> 'auth.users'::regclass
      group by k.oid, k.confrelid, k.conrelid, k.confdeltype
    loop
      loop
        execute case when fk.can_clear then format('update pg_temp.restore_tmp x set %s', fk.clear) else 'delete from pg_temp.restore_tmp x' end
          || format(' where %s and not exists (select 1 from %s y where %s)', fk.filled, fk.target, fk.matches)
          || case when fk.self then format(' and not exists (select 1 from pg_temp.restore_tmp y where %s)', fk.matches) else '' end;
        get diagnostics n = row_count;
        exit when n = 0;
      end loop;
    end loop;

    if p_overwrite and sets is not null then
      execute format('update public.%I x set %s from pg_temp.restore_tmp r where x.id = r.id and x.user_id = $1', t, sets) using p_owner;
      get diagnostics n = row_count;
      total := total + n;
    end if;
    execute format('insert into public.%I (%s) select %s from pg_temp.restore_tmp on conflict do nothing', t, cols, cols);
    get diagnostics n = row_count;
    total := total + n;
  end loop;
  return total;
end;
$$;

revoke all on function public.restore_rows(uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.restore_rows(uuid, jsonb, boolean) to service_role;
