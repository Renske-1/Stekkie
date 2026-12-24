-- Stekkie update: potjes die meegroeien en een back-up terugzetten met een knop (stap 85).
-- Plak dit in de Supabase SQL-editor en klik op Run. Je kunt het veilig vaker uitvoeren.

-- 85. Potjes die meegroeien (Reserveringen, Onderhoud en Onvoorzien in Vast budget) en een back-up terugzetten.
-- reserve_pots: vanaf wanneer een potje wordt bijgehouden en met welk bedrag. reserve_entries: per afgelopen maand wat
-- er bij kwam (month gevuld), en wat je er zelf in of uit deed (month leeg).
create table if not exists reserve_pots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  category text not null check (category in ('reservering', 'onderhoud', 'buffer')),
  start_date date not null,
  started_at timestamptz not null default now(),
  start_amount numeric(12, 2) not null check (start_amount >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

create table if not exists reserve_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  category text not null check (category in ('reservering', 'onderhoud', 'buffer')),
  month text check (month ~ '^\d{4}-\d{2}$'),
  date date not null,
  amount numeric(12, 2) not null,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, category, month)
);

do $$
declare
  t text;
begin
  foreach t in array array['reserve_pots', 'reserve_entries'] loop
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

-- Zet rijen uit een back-up terug voor één huishouden, in één keer: lukt er iets niet, dan verandert er niets.
-- Er wordt nooit iets verwijderd. p_overwrite: ook rijen die er nog zijn terugzetten naar hoe ze toen waren.
-- Alleen de server mag deze functie aanroepen (service_role), niet iemand die is ingelogd.
create or replace function public.restore_rows(p_owner uuid, p_tables jsonb, p_overwrite boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  part jsonb;
  t text;
  cols text;
  sets text;
  fk record;
  n integer;
  total integer := 0;
begin
  for part in select value from jsonb_array_elements(p_tables) loop
    t := part ->> 'table';
    if jsonb_array_length(part -> 'rows') = 0 then continue; end if;
    if (select count(*) from pg_catalog.pg_attribute a
        where a.attrelid = to_regclass(format('public.%I', t)) and a.attname in ('id', 'user_id') and not a.attisdropped) is distinct from 2 then
      raise exception 'Tabel % kan niet worden teruggezet.', t;
    end if;

    -- Alleen kolommen die toen al bestonden; nieuwere krijgen hun standaardwaarde.
    select string_agg(format('%I', a.attname), ', '), string_agg(format('%1$I = r.%1$I', a.attname), ', ') filter (where a.attname not in ('id', 'user_id'))
      into cols, sets
      from pg_catalog.pg_attribute a
      where a.attrelid = to_regclass(format('public.%I', t)) and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
        and (part -> 'rows' -> 0) ? a.attname;

    drop table if exists pg_temp.restore_tmp;
    execute format('create temp table restore_tmp on commit drop as select * from public.%I where false', t);
    execute format('insert into pg_temp.restore_tmp select * from jsonb_populate_recordset(null::public.%I, $1) x where x.user_id = $2', t) using part -> 'rows', p_owner;

    -- Verwijst een rij naar iets dat er niet meer is, dan vervalt de verwijzing, of de rij als hij er niet zonder kan.
    for fk in
      select k.confrelid::regclass::text as target, k.confrelid = k.conrelid as self, k.confdeltype = 'n' as can_clear,
        string_agg(format('x.%I is not null', a.attname), ' and ') as filled,
        string_agg(format('y.%I = x.%I', b.attname, a.attname), ' and ') as matches,
        string_agg(format('%I = null', a.attname), ', ') filter (where a.attname <> 'user_id') as clear
      from pg_catalog.pg_constraint k
      cross join lateral unnest(k.conkey, k.confkey) as c(from_col, to_col)
      join pg_catalog.pg_attribute a on a.attrelid = k.conrelid and a.attnum = c.from_col
      join pg_catalog.pg_attribute b on b.attrelid = k.confrelid and b.attnum = c.to_col
      where k.contype = 'f' and k.conrelid = to_regclass(format('public.%I', t)) and k.confrelid <> 'auth.users'::regclass
      group by k.oid, k.confrelid, k.conrelid, k.confdeltype
    loop
      loop
        execute case when fk.can_clear then format('update pg_temp.restore_tmp x set %s', fk.clear) else 'delete from pg_temp.restore_tmp x' end
          || format(' where %s and not exists (select 1 from %s y where %s)', fk.filled, fk.target, fk.matches)
          || case when fk.self then format(' and not exists (select 1 from pg_temp.restore_tmp y where %s)', fk.matches) else '' end;
        get diagnostics n = row_count;
        exit when n = 0;
      end loop;
    end loop;

    if p_overwrite and sets is not null then
      execute format('update public.%I x set %s from pg_temp.restore_tmp r where x.id = r.id and x.user_id = $1', t, sets) using p_owner;
      get diagnostics n = row_count;
      total := total + n;
    end if;
    execute format('insert into public.%I (%s) select %s from pg_temp.restore_tmp on conflict do nothing', t, cols, cols);
    get diagnostics n = row_count;
    total := total + n;
  end loop;
  return total;
end;
$$;

revoke all on function public.restore_rows(uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.restore_rows(uuid, jsonb, boolean) to service_role;

-- Controle: je hoort 3 rijen te zien.
select 'tabel ' || tablename as onderdeel from pg_tables where schemaname = 'public' and tablename in ('reserve_pots', 'reserve_entries')
union all
select 'functie restore_rows' from pg_proc where proname = 'restore_rows';
