-- ============================================================================
-- Mpangi-PM — durcissement sécurité : 3 fonctions RPC appelables sans
-- authentification, découvertes en testant l'API avec la seule clé anonyme
-- publique (celle qui circule forcément dans le code du navigateur).
--
-- dashboard_stats() : un visiteur non connecté pouvait lire les totaux
--   agrégés (nombre de marchés, montants) sans se connecter.
-- generate_alerts() : un visiteur non connecté pouvait déclencher à la
--   demande le moteur d'alertes (notifications en masse vers tous les
--   responsables/direction).
-- send_manual_reminder() : idem, un visiteur non connecté pouvait
--   déclencher un rappel sur n'importe quel marché existant.
-- ============================================================================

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
  from v_contracts_delay
  where auth.uid() is not null; -- vide si non authentifié, au lieu d'exposer les totaux
$$;

create or replace function send_manual_reminder(p_contract_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_message text;
  v_responsible_profile uuid;
  v_count int := 0;
  v_direction_count int := 0;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  select c.code, c.title, c.department_id, v.days_late, v.days_remaining, v.delay_bucket
    into r
  from contracts c
  join v_contracts_delay v on v.id = c.id
  where c.id = p_contract_id;

  if not found then
    raise exception 'Marché introuvable';
  end if;

  v_message := case
    when r.delay_bucket = 'en_retard' then format('Rappel : le marché %s est en retard de %s jour(s) — %s', r.code, r.days_late, r.title)
    else format('Rappel : le marché %s approche de son échéance (%s j) — %s', r.code, r.days_remaining, r.title)
  end;

  select p.profile_id into v_responsible_profile
  from contracts c
  join responsibles p on p.id = c.primary_responsible_id
  where c.id = p_contract_id;

  if v_responsible_profile is not null then
    insert into notifications (user_id, contract_id, message) values (v_responsible_profile, p_contract_id, v_message);
    v_count := v_count + 1;
  end if;

  insert into notifications (user_id, contract_id, message)
  select id, p_contract_id, v_message
  from profiles
  where role = 'direction'
    and (department_id = r.department_id or department_id is null)
    and id is distinct from v_responsible_profile;
  get diagnostics v_direction_count = row_count;
  v_count := v_count + v_direction_count;

  if v_count = 0 then
    raise exception 'Aucun destinataire trouvé (responsable sans compte utilisateur, aucune direction rattachée)';
  end if;

  insert into audit_logs (contract_id, user_id, action, details)
    values (p_contract_id, auth.uid(), 'rappel_envoye', jsonb_build_object('destinataires', v_count));

  return v_count;
end;
$$;

-- generate_alerts() est un job système (appelé par pg_cron, qui s'exécute
-- avec les droits du propriétaire de la tâche — jamais via l'API publique
-- avec la clé anonyme). On retire explicitement les droits d'exécution
-- accordés par défaut à anon/authenticated : seul le rôle propriétaire
-- (postgres, utilisé par pg_cron) peut encore l'appeler.
revoke execute on function generate_alerts() from public, anon, authenticated;
