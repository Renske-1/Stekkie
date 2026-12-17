-- Stekkie — update voor de prullenbak in Documenten (december 2026)
--
-- Plak dit in de Supabase SQL-editor en druk op Run. Je kunt het veilig vaker uitvoeren.
-- (Dit is hetzelfde als stap 76 onderaan schema.sql.)
--
-- Let op: draai dit VOORDAT de nieuwe versie van Stekkie live gaat. De nieuwe versie gebruikt deze kolommen.

-- 76. Prullenbak voor Documenten: verwijderen zet een tijdstip in deleted_at i.p.v. de rij weg te gooien.
-- Een map en alles erin krijgen hetzelfde tijdstip, zodat terugzetten precies die inhoud terugbrengt.
alter table documents add column if not exists deleted_at timestamptz;
alter table document_folders add column if not exists deleted_at timestamptz;

create index if not exists documents_deleted_idx on documents (deleted_at) where deleted_at is not null;
create index if not exists document_folders_deleted_idx on document_folders (deleted_at) where deleted_at is not null;

-- Controle: je hoort 2 rijen te zien.
select table_name || '.deleted_at' as onderdeel
from information_schema.columns
where column_name = 'deleted_at' and table_name in ('documents', 'document_folders');
