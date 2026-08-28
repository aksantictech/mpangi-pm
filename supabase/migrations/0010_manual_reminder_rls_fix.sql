-- ============================================================================
-- Mpangi-PM — corrige le rappel manuel bloqué par RLS
--
-- BUG : la Server Action sendReminder() insérait directement dans
-- `notifications` puis `audit_logs` avec le client authentifié normal.
-- Aucune des deux tables n'a de policy INSERT pour un utilisateur standard
-- (seules des fonctions SECURITY DEFINER — generate_alerts(),
-- log_contract_changes()… — y écrivent). RLS bloquait donc l'insertion
-- ("Votre rôle ne permet pas cette action") pour absolument tout le monde,
-- pas seulement "gestionnaire".
--
-- Correction : la logique passe dans une fonction SECURITY DEFINER dédiée,
-- appelée via supabase.rpc(), comme le fait déjà generate_alerts().
-- ============================================================================
create or replace function send_manual_reminder(p_contract_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_message text;
  v_responsible_profile uuid;
  v_count int := 0;
  v_direction_count int := 0;
begin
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
