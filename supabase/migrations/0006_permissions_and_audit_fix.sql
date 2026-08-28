-- ============================================================================
-- Mpangi-PM — corrige un bug bloquant l'écriture pour tout le monde, et
-- ajoute des permissions additionnelles accordables par compte depuis /admin
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BUG CRITIQUE : audit_logs n'avait aucune policy d'INSERT. Les triggers
-- log_contract_changes() et apply_payment() (déclenchés à chaque création de
-- marché, changement de statut ou paiement) tentaient d'y insérer une ligne
-- en s'exécutant avec les droits de l'utilisateur connecté (pas du
-- propriétaire de la fonction) : sans policy d'INSERT correspondante, RLS
-- bloquait l'écriture et annulait toute la transaction — y compris la
-- création du marché elle-même. Cela n'était jamais apparu avec les données
-- de démonstration (insérées via la Service Role, qui contourne RLS) ; le
-- premier gestionnaire à créer un marché depuis l'application a été bloqué.
-- Correction : ces fonctions s'exécutent maintenant en SECURITY DEFINER,
-- comme handle_new_user(), pour ne plus dépendre des droits RLS de
-- l'utilisateur sur audit_logs.
-- ----------------------------------------------------------------------------
create or replace function log_contract_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, new.created_by, 'marche_cree', jsonb_build_object('code', new.code));
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, auth.uid(), 'changement_statut',
        jsonb_build_object('ancien', old.status, 'nouveau', new.status));
  end if;

  if new.primary_responsible_id is distinct from old.primary_responsible_id then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, auth.uid(), 'changement_responsable',
        jsonb_build_object('ancien', old.primary_responsible_id, 'nouveau', new.primary_responsible_id));
  end if;

  if new.due_date is distinct from old.due_date or new.amount_total is distinct from old.amount_total then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, auth.uid(), 'modification_dates_montants',
        jsonb_build_object('due_date', new.due_date, 'amount_total', new.amount_total));
  end if;

  return new;
end;
$$;

create or replace function apply_payment()
returns trigger language plpgsql security definer set search_path = public as $$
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

-- ----------------------------------------------------------------------------
-- Permissions additionnelles par compte, accordables depuis /admin en plus
-- du rôle de base — sans devoir promouvoir quelqu'un "gestionnaire" ou
-- "admin" juste pour une capacité précise.
-- ----------------------------------------------------------------------------
alter table profiles add column if not exists extra_permissions jsonb not null default '{}'::jsonb;

-- Clés reconnues : contracts_write, org_write, types_write, view_audit.
-- (manage_users reste réservé au rôle admin lui-même, jamais accordable en
-- extra — éviter qu'une case à cocher ouvre un chemin vers l'administration
-- complète des comptes.)
create or replace function has_permission(perm text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  r app_role;
  extra jsonb;
begin
  select role, extra_permissions into r, extra from profiles where id = auth.uid();
  if r is null then
    return false;
  end if;
  if r = 'admin' then
    return true;
  end if;
  if extra ? perm and (extra ->> perm)::boolean then
    return true;
  end if;

  return case
    when perm = 'contracts_write' and r = 'gestionnaire' then true
    when perm = 'org_write' and r = 'gestionnaire' then true
    when perm = 'view_audit' and r = 'direction' then true
    else false
  end;
end;
$$;

-- ----------------------------------------------------------------------------
-- Remplace les policies d'écriture basées uniquement sur le rôle par
-- has_permission(), qui tient compte des permissions additionnelles.
-- ----------------------------------------------------------------------------
drop policy if exists "contracts_write_admin_gestionnaire" on contracts;
create policy "contracts_write_admin_gestionnaire" on contracts
  for insert with check (has_permission('contracts_write'));

drop policy if exists "contracts_update_admin_gestionnaire" on contracts;
create policy "contracts_update_admin_gestionnaire" on contracts
  for update using (has_permission('contracts_write'));

drop policy if exists "contract_responsibles_write" on contract_responsibles;
create policy "contract_responsibles_write" on contract_responsibles
  for all using (has_permission('contracts_write'));

drop policy if exists "milestones_write" on contract_milestones;
create policy "milestones_write" on contract_milestones
  for all using (has_permission('contracts_write'));

drop policy if exists "bidders_write" on bidders;
create policy "bidders_write" on bidders
  for all using (has_permission('contracts_write'));

drop policy if exists "payments_insert" on payments;
create policy "payments_insert" on payments
  for insert with check (has_permission('contracts_write'));

drop policy if exists "departments_admin_write" on departments;
create policy "departments_admin_write" on departments
  for all using (has_permission('org_write'));

drop policy if exists "responsibles_write" on responsibles;
create policy "responsibles_write" on responsibles
  for all using (has_permission('org_write'));

drop policy if exists "providers_write" on providers;
create policy "providers_write" on providers
  for all using (has_permission('org_write'));

drop policy if exists "contract_types_admin_write" on contract_types;
create policy "contract_types_admin_write" on contract_types
  for all using (has_permission('types_write'));

drop policy if exists "audit_logs_select" on audit_logs;
create policy "audit_logs_select" on audit_logs
  for select using (has_permission('view_audit'));
