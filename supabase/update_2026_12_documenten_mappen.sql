-- Stekkie — update voor Documenten in mappen (december 2026)
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren:
-- wat al bestaat wordt overgeslagen. (Dit is hetzelfde als stap 75 onderaan schema.sql.)
-- Je kunt dit draaien vóór of na het live zetten van de nieuwe versie.

-- 75. Documenten in mappen, zoals de Verkenner van Windows: mappen (ook mappen in mappen) en per document de map waar het in staat.
create table if not exists document_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default household_owner() references auth.users (id) on delete cascade,
  parent_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  -- Een submap hoort altijd bij een map van hetzelfde huishouden; map weg = submappen weg.
  foreign key (parent_id, user_id) references document_folders (id, user_id) on delete cascade
);

create index if not exists document_folders_parent_idx on document_folders (parent_id);

alter table documents add column if not exists folder_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'documents_folder_fk') then
    -- Wordt een map toch verwijderd terwijl er nog bestanden in staan, dan komen die bovenaan in Documenten terecht.
    alter table documents
      add constraint documents_folder_fk foreign key (folder_id, user_id)
      references document_folders (id, user_id) on delete set null (folder_id);
  end if;
end $$;

create index if not exists documents_folder_idx on documents (folder_id);

do $$
declare
  t text := 'document_folders';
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

-- Controle: je hoort 3 rijen te zien (de tabel, de nieuwe kolom en de koppeling).
select 'tabel document_folders' as onderdeel from information_schema.tables where table_name = 'document_folders'
union all
select 'kolom documents.folder_id' from information_schema.columns where table_name = 'documents' and column_name = 'folder_id'
union all
select 'koppeling documents_folder_fk' from pg_constraint where conname = 'documents_folder_fk';
