-- Controle van de toegangsregels. Plak dit in de Supabase SQL-editor en druk op Run.
-- Verwacht resultaat: bij "vreemde" overal 0 rijen (een buitenstaander ziet niets),
-- bij "eigenaar" de aantallen van je eigen gegevens.
create or replace function public.rls_check(uid uuid)
returns table(tabel text, zichtbaar bigint)
language plpgsql
as $$
declare
  t text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
  foreach t in array array[
    'budget_sections', 'budget_items', 'build_costs', 'unexpected_costs', 'extra_income', 'gifts',
    'savings_goals', 'savings_buckets', 'savings_bucket_entries', 'household_split', 'shared_expenses',
    'purchases', 'planning_tasks', 'maintenance_tasks', 'shopping_items', 'contractors', 'documents',
    'photos', 'inspirations', 'household_settings', 'household_members', 'house_settings',
    'bank_transactions', 'bank_rules', 'calendar_events', 'calendar_feeds', 'noodmap_items', 'noodmap_viewers', 'kid_profiles', 'kid_transactions', 'kid_goals', 'kid_goal_deposits', 'kid_subscriptions', 'kid_birthdays', 'kid_events', 'push_subscriptions', 'seen_notifications', 'invited_emails', 'error_log', 'contracts', 'household_tasks', 'meal_plan', 'birthdays', 'meter_readings', 'vehicles', 'vehicle_maintenance', 'document_folders', 'recipes', 'reserve_pots', 'reserve_entries'
  ] loop
    tabel := t;
    execute format('select count(*) from public.%I', t) into zichtbaar;
    return next;
  end loop;
  execute 'reset role';
end;
$$;

select 'vreemde' as wie, * from public.rls_check(gen_random_uuid())
union all
select 'eigenaar', * from public.rls_check((select id from auth.users where email = 'renskeroovers7@gmail.com'))
order by 1 desc, 3 desc, 2;

drop function public.rls_check(uuid);
