-- Stekkie — update voor de nieuwste functies (november 2026)
-- Spaardoelen met streefdatum, verjaardagen met cadeaubudget, energie/water bijhouden,
-- aftrekbare uitgaven voor de aangifte en Overzicht aanpassen.
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren:
-- wat al bestaat wordt overgeslagen. (Dit is hetzelfde als stap 70 t/m 72 onderaan schema.sql.)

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

-- Controle: dit moet 5 rijen teruggeven (2 tabellen en 3 kolommen).
select 'tabel' as soort, table_name as naam from information_schema.tables
 where table_schema = 'public' and table_name in ('birthdays', 'meter_readings')
union all
select 'kolom', table_name || '.' || column_name from information_schema.columns
 where table_schema = 'public'
   and (table_name, column_name) in (('savings_buckets', 'target_date'), ('unexpected_costs', 'deductible'), ('house_settings', 'overview_layout'));
