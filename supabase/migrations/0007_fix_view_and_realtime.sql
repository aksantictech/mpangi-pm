-- ============================================================================
-- Mpangi-PM — corrige la vue de délais (colonnes manquantes) + active le
-- temps réel sur les tables clés
--
-- ⚠️ NE PAS EXÉCUTER TEL QUEL : `create or replace view` échoue ici avec
-- "cannot change name of view column" (Postgres n'autorise pas d'insérer
-- de nouvelles colonnes au milieu d'une vue existante). Passez directement
-- à 0008_fix_view_column_order.sql, qui corrige ce point (drop + recreate)
-- et rejoue aussi l'activation du temps réel au cas où cette transaction
-- ait été annulée.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BUG : v_contracts_delay a été créée (migration 0001) avec `select c.*`,
-- qui fige la liste des colonnes AU MOMENT de la création de la vue. Les
-- colonnes ajoutées ensuite à `contracts` (category_id, submission_date —
-- migrations 0004/0005) n'apparaissent donc jamais dans la vue, même si
-- elles existent bien dans la table. Résultat concret : la fiche d'un
-- marché ayant une catégorie renvoyait une erreur PostgREST ("Could not
-- find a relationship... category_id") au lieu de s'afficher — 404 côté
-- appli. On recrée la vue à l'identique pour qu'elle reprenne la liste de
-- colonnes actuelle de `contracts`.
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
-- Temps réel : permet aux navigateurs ouverts (autres postes, autres
-- onglets) de recevoir les changements dès qu'ils se produisent, sans
-- attendre un rechargement manuel. Sans effet si déjà activé.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'contracts'
  ) then
    alter publication supabase_realtime add table contracts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'payments'
  ) then
    alter publication supabase_realtime add table payments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'bidders'
  ) then
    alter publication supabase_realtime add table bidders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table notifications;
  end if;
end $$;
