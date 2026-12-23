-- Stekkie update: posten slepen in Vast budget (stap 81).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

alter table budget_items add column if not exists sort_order integer;

-- Controle: je hoort 1 rij te zien.
select 'kolom budget_items.sort_order' as onderdeel from information_schema.columns where table_name = 'budget_items' and column_name = 'sort_order';
