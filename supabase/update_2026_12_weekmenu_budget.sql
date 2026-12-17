-- Stekkie — update voor het weekmenu met budget (december 2026)
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren:
-- wat al bestaat wordt overgeslagen. (Dit is hetzelfde als stap 77 onderaan schema.sql.)
-- Draai dit VÓÓR het live zetten van de nieuwe versie.

-- 77. Weekmenu met budget: supermarkt en weekbudget per huishouden, en per maaltijd de gekozen producten met prijs.
alter table household_settings add column if not exists meal_store text;
alter table household_settings add column if not exists meal_budget numeric(8, 2) check (meal_budget is null or meal_budget >= 0);
alter table meal_plan add column if not exists items jsonb;

-- Controle: je hoort 3 rijen te zien.
select 'kolom household_settings.meal_store' as onderdeel from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_store'
union all
select 'kolom household_settings.meal_budget' from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_budget'
union all
select 'kolom meal_plan.items' from information_schema.columns where table_name = 'meal_plan' and column_name = 'items';
