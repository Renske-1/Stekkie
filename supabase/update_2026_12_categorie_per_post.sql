-- Stekkie update: per post een categorie in Vast budget (stap 84).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

alter table budget_items add column if not exists category text;
alter table budget_items drop constraint if exists budget_items_category_check;
alter table budget_items add constraint budget_items_category_check check (category is null or category in ('vast', 'reservering', 'onderhoud', 'buffer'));

-- Controle: je hoort 1 rij te zien.
select 'kolom budget_items.category' as onderdeel from information_schema.columns where table_name = 'budget_items' and column_name = 'category';
