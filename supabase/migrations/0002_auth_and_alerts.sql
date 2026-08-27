-- ============================================================================
-- Mpangi-PM — création automatique du profil + moteur d'alertes planifié
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Crée un profil (rôle "consultation" par défaut) à chaque inscription Auth.
-- L'administrateur ajuste ensuite le rôle depuis l'écran Administration.
-- ----------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    'consultation'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- Journalise les changements de statut / responsable sur un marché.
-- ----------------------------------------------------------------------------
create or replace function log_contract_changes()
returns trigger language plpgsql as $$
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

create trigger contracts_audit
  after insert or update on contracts
  for each row execute function log_contract_changes();

-- ----------------------------------------------------------------------------
-- generate_alerts() — à appeler une fois par jour (pg_cron ou Edge Function
-- planifiée) : crée les alertes non dupliquées et notifie le responsable
-- principal + son superviseur direct (rôle "direction" du même service).
-- ----------------------------------------------------------------------------
create or replace function generate_alerts()
returns void language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_level alert_level;
  v_message text;
  v_profile_id uuid;
begin
  for r in
    select * from v_contracts_delay
    where status not in ('cloture', 'annule', 'brouillon', 'suspendu')
  loop
    v_level := case r.delay_bucket
      when 'pre_alerte' then 'pre_alerte'::alert_level
      when 'alerte' then 'alerte'::alert_level
      when 'critique' then 'critique'::alert_level
      when 'en_retard' then 'retard'::alert_level
      else null
    end;

    continue when v_level is null;

    -- évite les doublons : une alerte du même niveau non résolue existe déjà
    if exists (
      select 1 from alerts
      where contract_id = r.id and level = v_level and resolved = false
        and triggered_at::date = current_date
    ) then
      continue;
    end if;

    insert into alerts (contract_id, level) values (r.id, v_level);

    v_message := case v_level
      when 'retard' then format('Marché %s en retard de %s jour(s).', r.code, r.days_late)
      else format('Marché %s : échéance dans %s jour(s).', r.code, r.days_remaining)
    end;

    select profile_id into v_profile_id from responsibles where id = r.primary_responsible_id;

    if v_profile_id is not null then
      insert into notifications (user_id, contract_id, message)
        values (v_profile_id, r.id, v_message);
    end if;

    -- notifie également les comptes "direction" du même service
    insert into notifications (user_id, contract_id, message)
      select id, r.id, v_message
      from profiles
      where role = 'direction'
        and (department_id = r.department_id or department_id is null);
  end loop;

  -- statut automatique "en_retard" pour les marchés échus non clôturés
  update contracts
    set status = 'en_retard'
    where due_date < current_date
      and status in ('en_cours', 'a_surveiller');
end;
$$;
