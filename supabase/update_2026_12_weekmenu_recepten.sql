-- Stekkie — update voor het weekmenu met budget en het receptenboek (december 2026)
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren:
-- wat al bestaat wordt overgeslagen. (Dit zijn stap 77 en 78 onderaan schema.sql.)
-- Draai dit VÓÓR het live zetten van de nieuwe versie.

-- 77. Weekmenu met budget: supermarkt en weekbudget per huishouden, en per maaltijd de gekozen producten met prijs.
alter table household_settings add column if not exists meal_store text;
alter table household_settings add column if not exists meal_budget numeric(8, 2) check (meal_budget is null or meal_budget >= 0);
alter table meal_plan add column if not exists items jsonb;

-- 78. Receptenboek: eigen recepten met labels, en de wensen en allergieën van het huishouden.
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

-- Controle: je hoort 6 rijen te zien.
select 'kolom household_settings.meal_store' as onderdeel from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_store'
union all
select 'kolom household_settings.meal_budget' from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_budget'
union all
select 'kolom meal_plan.items' from information_schema.columns where table_name = 'meal_plan' and column_name = 'items'
union all
select 'tabel recipes' from information_schema.tables where table_name = 'recipes'
union all
select 'kolom household_settings.meal_wishes' from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_wishes'
union all
select 'kolom household_settings.meal_allergies' from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_allergies';
