-- ============================================================================
-- Mpangi-PM — schéma initial
-- Suivi des marchés et des délais (MVP RDC)
-- ============================================================================
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Rôles applicatifs
-- admin                : paramétrage et supervision globale
-- gestionnaire         : suivi opérationnel des marchés qui lui sont confiés
-- direction            : pilotage, lecture du tableau de bord et des rapports
-- consultation         : lecture seule
-- ----------------------------------------------------------------------------
create type app_role as enum ('admin', 'gestionnaire', 'direction', 'consultation');

create type contract_status as enum (
  'brouillon', 'en_cours', 'a_surveiller', 'en_retard', 'suspendu', 'cloture', 'annule'
);

create type contract_currency as enum ('USD', 'CDF', 'AUTRE');

create type alert_level as enum ('pre_alerte', 'alerte', 'critique', 'echeance', 'retard');

-- ----------------------------------------------------------------------------
-- profiles — un profil par utilisateur Supabase Auth
-- ----------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role app_role not null default 'consultation',
  department_id uuid,
  phone text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- departments — services / directions
-- ----------------------------------------------------------------------------
create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table profiles
  add constraint profiles_department_fk
  foreign key (department_id) references departments (id) on delete set null;

-- ----------------------------------------------------------------------------
-- responsibles — fiche des responsables (peuvent ne pas avoir de compte)
-- ----------------------------------------------------------------------------
create table responsibles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles (id) on delete set null,
  full_name text not null,
  function_title text,
  department_id uuid references departments (id) on delete set null,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- alert_thresholds — seuils configurables (globaux ou par service)
-- ----------------------------------------------------------------------------
create table alert_thresholds (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references departments (id) on delete cascade,
  pre_alert_days int not null default 30,
  alert_days int not null default 15,
  critical_days int not null default 7,
  created_at timestamptz not null default now(),
  unique (department_id)
);

-- seuils par défaut globaux (department_id null)
insert into alert_thresholds (department_id, pre_alert_days, alert_days, critical_days)
values (null, 30, 15, 7);

-- ----------------------------------------------------------------------------
-- contracts — marchés
-- ----------------------------------------------------------------------------
create table contracts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text,
  category text,
  department_id uuid references departments (id) on delete set null,
  primary_responsible_id uuid not null references responsibles (id),
  launch_date date,
  signature_date date,
  due_date date not null,
  duration_days int,
  amount_total numeric(14, 2) not null default 0,
  currency contract_currency not null default 'USD',
  amount_paid numeric(14, 2) not null default 0,
  balance numeric(14, 2) generated always as (amount_total - amount_paid) stored,
  status contract_status not null default 'brouillon',
  notes text,
  created_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint balance_not_negative check (amount_total - amount_paid >= 0 or status = 'annule')
);

create index contracts_status_idx on contracts (status);
create index contracts_due_date_idx on contracts (due_date);
create index contracts_department_idx on contracts (department_id);

-- responsables associés (au-delà du principal)
create table contract_responsibles (
  contract_id uuid not null references contracts (id) on delete cascade,
  responsible_id uuid not null references responsibles (id) on delete cascade,
  role_label text default 'associe',
  primary key (contract_id, responsible_id)
);

-- échéances / étapes d'un marché
create table contract_milestones (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts (id) on delete cascade,
  label text not null,
  target_date date not null,
  completed_at date,
  created_at timestamptz not null default now()
);

-- soumissionnaires (offres reçues) et gagnant
create table bidders (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts (id) on delete cascade,
  company_name text not null,
  contact_name text,
  phone text,
  email text,
  offer_amount numeric(14, 2),
  is_winner boolean not null default false,
  created_at timestamptz not null default now()
);

-- un seul gagnant par marché
create unique index bidders_one_winner_per_contract
  on bidders (contract_id)
  where (is_winner);

-- paiements enregistrés
create table payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  payment_date date not null default current_date,
  note text,
  created_by uuid references profiles (id),
  created_at timestamptz not null default now()
);

create index payments_contract_idx on payments (contract_id);

-- alertes générées par le moteur de délais
create table alerts (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts (id) on delete cascade,
  level alert_level not null,
  triggered_at timestamptz not null default now(),
  resolved boolean not null default false
);

create index alerts_contract_idx on alerts (contract_id);

-- notifications utilisateurs
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  contract_id uuid references contracts (id) on delete cascade,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on notifications (user_id, read);

-- historique / traçabilité
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid references contracts (id) on delete set null,
  user_id uuid references profiles (id),
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_contract_idx on audit_logs (contract_id);

-- ----------------------------------------------------------------------------
-- updated_at automatique sur contracts
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger contracts_set_updated_at
  before update on contracts
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- paiements : maintenir amount_paid sur le marché
-- ----------------------------------------------------------------------------
create or replace function apply_payment()
returns trigger language plpgsql as $$
begin
  update contracts
    set amount_paid = amount_paid + new.amount
    where id = new.contract_id;

  insert into audit_logs (contract_id, user_id, action, details)
    values (new.contract_id, new.created_by, 'paiement_enregistre',
      jsonb_build_object('amount', new.amount, 'payment_date', new.payment_date));

  return new;
end;
$$;

create trigger payments_apply
  after insert on payments
  for each row execute function apply_payment();

-- ----------------------------------------------------------------------------
-- vue : marchés avec calcul automatique des délais
-- ----------------------------------------------------------------------------
create or replace view v_contracts_delay as
select
  c.*,
  coalesce(t.pre_alert_days, g.pre_alert_days, 30) as pre_alert_days,
  coalesce(t.alert_days, g.alert_days, 15) as alert_days,
  coalesce(t.critical_days, g.critical_days, 7) as critical_days,
  (c.due_date - current_date) as days_remaining,
  case
    when c.status in ('cloture', 'annule') then 0
    when c.due_date < current_date then (current_date - c.due_date)
    else 0
  end as days_late,
  case
    when c.status in ('cloture', 'annule', 'suspendu', 'brouillon') then c.status::text
    when c.due_date < current_date then 'en_retard'
    when c.due_date - current_date <= coalesce(t.critical_days, g.critical_days, 7) then 'critique'
    when c.due_date - current_date <= coalesce(t.alert_days, g.alert_days, 15) then 'alerte'
    when c.due_date - current_date <= coalesce(t.pre_alert_days, g.pre_alert_days, 30) then 'pre_alerte'
    else 'normal'
  end as delay_bucket
from contracts c
left join alert_thresholds t on t.department_id = c.department_id
left join alert_thresholds g on g.department_id is null;

-- ----------------------------------------------------------------------------
-- fonction : statistiques du tableau de bord
-- ----------------------------------------------------------------------------
create or replace function dashboard_stats()
returns table (
  total_contracts bigint,
  en_cours bigint,
  echeance_30j bigint,
  en_retard bigint,
  clotures bigint,
  amount_total numeric,
  amount_paid numeric,
  balance numeric
) language sql stable as $$
  select
    count(*) as total_contracts,
    count(*) filter (where status = 'en_cours') as en_cours,
    count(*) filter (where delay_bucket in ('pre_alerte', 'alerte', 'critique')) as echeance_30j,
    count(*) filter (where delay_bucket = 'en_retard') as en_retard,
    count(*) filter (where status = 'cloture') as clotures,
    coalesce(sum(amount_total), 0) as amount_total,
    coalesce(sum(amount_paid), 0) as amount_paid,
    coalesce(sum(balance), 0) as balance
  from v_contracts_delay;
$$;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table profiles enable row level security;
alter table departments enable row level security;
alter table responsibles enable row level security;
alter table alert_thresholds enable row level security;
alter table contracts enable row level security;
alter table contract_responsibles enable row level security;
alter table contract_milestones enable row level security;
alter table bidders enable row level security;
alter table payments enable row level security;
alter table alerts enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

create or replace function current_role_name()
returns app_role language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

-- profiles
create policy "profiles_select_own_or_admin" on profiles
  for select using (id = auth.uid() or current_role_name() = 'admin');
create policy "profiles_update_own" on profiles
  for update using (id = auth.uid());
create policy "profiles_admin_write" on profiles
  for all using (current_role_name() = 'admin');

-- departments — lecture pour tous les authentifiés, écriture admin
create policy "departments_select_all" on departments
  for select using (auth.role() = 'authenticated');
create policy "departments_admin_write" on departments
  for all using (current_role_name() = 'admin');

-- responsibles
create policy "responsibles_select_all" on responsibles
  for select using (auth.role() = 'authenticated');
create policy "responsibles_write" on responsibles
  for all using (current_role_name() in ('admin', 'gestionnaire'));

-- alert_thresholds
create policy "thresholds_select_all" on alert_thresholds
  for select using (auth.role() = 'authenticated');
create policy "thresholds_admin_write" on alert_thresholds
  for all using (current_role_name() = 'admin');

-- contracts — vue globale pour tous les rôles authentifiés (coordinateurs, direction, consultation)
create policy "contracts_select_all" on contracts
  for select using (auth.role() = 'authenticated');
create policy "contracts_write_admin_gestionnaire" on contracts
  for insert with check (current_role_name() in ('admin', 'gestionnaire'));
create policy "contracts_update_admin_gestionnaire" on contracts
  for update using (current_role_name() in ('admin', 'gestionnaire'));
create policy "contracts_delete_admin" on contracts
  for delete using (current_role_name() = 'admin');

-- contract_responsibles / milestones / bidders / payments : lecture globale, écriture admin+gestionnaire
create policy "contract_responsibles_select" on contract_responsibles
  for select using (auth.role() = 'authenticated');
create policy "contract_responsibles_write" on contract_responsibles
  for all using (current_role_name() in ('admin', 'gestionnaire'));

create policy "milestones_select" on contract_milestones
  for select using (auth.role() = 'authenticated');
create policy "milestones_write" on contract_milestones
  for all using (current_role_name() in ('admin', 'gestionnaire'));

create policy "bidders_select" on bidders
  for select using (auth.role() = 'authenticated');
create policy "bidders_write" on bidders
  for all using (current_role_name() in ('admin', 'gestionnaire'));

create policy "payments_select" on payments
  for select using (auth.role() = 'authenticated');
create policy "payments_insert" on payments
  for insert with check (current_role_name() in ('admin', 'gestionnaire'));

-- alerts — lecture globale, écriture système (service role) uniquement
create policy "alerts_select" on alerts
  for select using (auth.role() = 'authenticated');

-- notifications — chaque utilisateur ne voit que les siennes
create policy "notifications_select_own" on notifications
  for select using (user_id = auth.uid());
create policy "notifications_update_own" on notifications
  for update using (user_id = auth.uid());

-- audit_logs — lecture admin + direction
create policy "audit_logs_select" on audit_logs
  for select using (current_role_name() in ('admin', 'direction'));
