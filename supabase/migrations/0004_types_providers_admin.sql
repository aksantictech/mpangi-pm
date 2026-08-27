-- ============================================================================
-- Mpangi-PM — types de marché, fournisseurs, statuts actif/archivé,
-- rôles étendus, prénom/nom
-- ============================================================================

-- ----------------------------------------------------------------------------
-- contract_types — liste des catégories de marché, gérée depuis /admin
-- ----------------------------------------------------------------------------
create table contract_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into contract_types (name) values
  ('Travaux publics'), ('Fournitures'), ('Services'), ('Études'), ('Consultance')
on conflict (name) do nothing;

alter table contracts add column if not exists category_id uuid references contract_types (id);

-- ----------------------------------------------------------------------------
-- providers — répertoire des fournisseurs/prestataires (indépendant des
-- soumissionnaires ponctuels saisis sur un marché : sert à préremplir).
-- ----------------------------------------------------------------------------
create table providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  responsible_name text,
  email text,
  phone text,
  address text,
  notes text,
  logo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- relie un soumissionnaire saisi sur un marché à une fiche fournisseur
-- (facultatif : on peut toujours saisir un soumissionnaire ponctuel sans fiche).
alter table bidders add column if not exists provider_id uuid references providers (id);

-- bucket public pour les logos fournisseurs
insert into storage.buckets (id, name, public)
values ('providers', 'providers', true)
on conflict (id) do nothing;

create policy "providers_logos_public_read"
  on storage.objects for select
  using (bucket_id = 'providers');

create policy "providers_logos_write"
  on storage.objects for insert
  with check (bucket_id = 'providers');

create policy "providers_logos_update"
  on storage.objects for update
  using (bucket_id = 'providers');

create policy "providers_logos_delete"
  on storage.objects for delete
  using (bucket_id = 'providers');

-- ----------------------------------------------------------------------------
-- departments / responsibles — activer/désactiver sans supprimer l'historique
-- ----------------------------------------------------------------------------
alter table departments add column if not exists active boolean not null default true;
alter table responsibles add column if not exists active boolean not null default true;

-- ----------------------------------------------------------------------------
-- profiles — prénom/nom, statut actif/archivé, libellé de rôle personnalisé
-- ----------------------------------------------------------------------------
alter table profiles add column if not exists first_name text;
alter table profiles add column if not exists last_name text;
alter table profiles add column if not exists active boolean not null default true;
alter table profiles add column if not exists archived boolean not null default false;
-- libellé libre affiché en plus du rôle technique (admin/gestionnaire/...),
-- pour distinguer des "types d'utilisateurs" sans toucher aux droits d'accès
-- (qui restent portés par les 4 rôles ci-dessus, contrôlés par les policies RLS).
alter table profiles add column if not exists custom_role_label text;

-- e-mail dupliqué depuis auth.users (non accessible autrement côté client) —
-- utile pour l'écran Administration. Rempli à l'inscription, backfillé ici
-- pour les comptes déjà créés.
alter table profiles add column if not exists email text;
update profiles p set email = u.email from auth.users u where p.id = u.id and p.email is null;

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, role, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    'consultation',
    new.email
  );
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- RLS
-- ----------------------------------------------------------------------------
alter table contract_types enable row level security;
alter table providers enable row level security;

create policy "contract_types_select_all" on contract_types
  for select using (auth.role() = 'authenticated');
create policy "contract_types_admin_write" on contract_types
  for all using (current_role_name() = 'admin');

create policy "providers_select_all" on providers
  for select using (auth.role() = 'authenticated');
create policy "providers_write" on providers
  for all using (current_role_name() in ('admin', 'gestionnaire'));

-- departments / responsibles : autoriser aussi la mise à jour (activer/
-- désactiver) et la suppression pour admin (les policies "all" existantes
-- couvrent déjà insert/update/delete pour departments admin et
-- responsibles admin+gestionnaire — rien à ajouter ici).
