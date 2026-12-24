-- Stekkie update: apart kopje Buffer in Vast budget (stap 80).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

alter table budget_sections drop constraint if exists budget_sections_role_check;
alter table budget_sections add constraint budget_sections_role_check check (role in ('normaal', 'sparen', 'wonen', 'reservering', 'onderhoud', 'buffer'));
alter table budget_section_template drop constraint if exists budget_section_template_role_check;
alter table budget_section_template add constraint budget_section_template_role_check check (role in ('normaal', 'sparen', 'wonen', 'reservering', 'onderhoud', 'buffer'));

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

-- Controle: je hoort minstens 1 rij te zien, met role = buffer.
select label, type, role from budget_sections
where role = 'buffer' and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com');
