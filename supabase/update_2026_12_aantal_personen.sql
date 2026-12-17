-- Stekkie update: aantal personen bij recepten (stap 79).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

alter table household_settings add column if not exists meal_people int check (meal_people is null or meal_people between 1 and 20);

-- Controle: je hoort 1 rij te zien.
select 'kolom household_settings.meal_people' as onderdeel from information_schema.columns where table_name = 'household_settings' and column_name = 'meal_people';
