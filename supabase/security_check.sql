-- Beveiligingscontrole van de database. Plak dit in de Supabase SQL-editor en druk op Run.
-- Verwacht resultaat: ALLEEN de regel "bucket is publiek | site-content". Alles wat daar nog bij staat
-- is een probleem; kopieer het resultaat dan terug naar de chat.
select 'tabel zonder RLS' as controle, tablename::text as detail
from pg_tables
where schemaname = 'public' and not rowsecurity

union all
select 'RLS aan maar geen enkele policy (niemand kan erbij)', c.relname::text
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)

union all
select 'policy staat alles toe (using true) behalve lezen', tablename || ' / ' || policyname
from pg_policies
where schemaname = 'public' and cmd <> 'SELECT' and (qual = 'true' or with_check = 'true')

union all
select 'bucket is publiek', id::text
from storage.buckets
where public

union all
select 'bestandsregel zonder huishouden- of beheerdercheck', policyname::text
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and coalesce(qual, '') not like '%household_owner%'
  and coalesce(qual, '') not like '%is_admin%'

union all
select 'ontbrekende trigger', t.naam
from (values ('protect_house_settings_admin'), ('block_signups_when_closed'), ('check_household_member')) as t(naam)
where not exists (select 1 from pg_trigger where tgname = t.naam)

union all
select 'iemand anders dan jij is beheerder', hs.user_id::text
from house_settings hs
where hs.is_admin
  and hs.user_id <> (select id from auth.users where email = 'renskeroovers7@gmail.com')

order by 1, 2;
