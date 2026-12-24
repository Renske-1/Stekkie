-- Stekkie update: Vast budget verdeeld in kopjes (stap 83).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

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

-- Controle: je hoort minstens 3 rijen te zien, met buffer, onderhoud en reservering.
select label, role from budget_sections
where role in ('reservering', 'onderhoud', 'buffer') and user_id = (select id from auth.users where email = 'renskeroovers7@gmail.com')
order by role;
