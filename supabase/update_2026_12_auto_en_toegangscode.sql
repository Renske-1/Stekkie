-- Stekkie — update voor de Auto-pagina en een beter beschermde toegangscode (december 2026)
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren:
-- wat al bestaat wordt overgeslagen. (Dit is hetzelfde als stap 73 en 74 onderaan schema.sql.)
--
-- Let op: draai dit pas als de nieuwe versie van Stekkie live staat. De nieuwe beveiliging van de
-- toegangscode werkt alleen samen met die versie.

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

-- Controle: dit geeft per onderdeel één rij met "ok" of "ontbreekt".
select 'Toegangscode beschermd (trigger)' as onderdeel,
       case when exists (select 1 from pg_trigger where tgname = 'protect_house_settings_lock' and tgrelid = 'public.house_settings'::regclass)
            then 'ok' else 'ontbreekt' end as status
union all
select 'Tabel vehicles (auto''s)',
       case when to_regclass('public.vehicles') is not null then 'ok' else 'ontbreekt' end
union all
select 'Tabel vehicle_maintenance (onderhoud)',
       case when to_regclass('public.vehicle_maintenance') is not null then 'ok' else 'ontbreekt' end
union all
select 'Beveiliging vehicles',
       case when (select relrowsecurity from pg_class where oid = to_regclass('public.vehicles'))
             and (select count(*) from pg_policies where schemaname = 'public' and tablename = 'vehicles' and policyname in ('huishouden', 'tweestaps vereist')) = 2
            then 'ok' else 'ontbreekt' end
union all
select 'Beveiliging vehicle_maintenance',
       case when (select relrowsecurity from pg_class where oid = to_regclass('public.vehicle_maintenance'))
             and (select count(*) from pg_policies where schemaname = 'public' and tablename = 'vehicle_maintenance' and policyname in ('huishouden', 'tweestaps vereist')) = 2
            then 'ok' else 'ontbreekt' end;
