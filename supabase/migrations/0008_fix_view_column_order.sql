-- ============================================================================
-- Mpangi-PM — corrige l'échec de la migration 0007
--
-- `create or replace view` refuse de changer la position/le nom d'une
-- colonne existante ; il ne permet d'ajouter des colonnes qu'à la toute
-- fin de la liste. Comme `category_id` et `submission_date` (ajoutées à
-- `contracts` après coup) se glissent, via `c.*`, AVANT les colonnes
-- calculées (pre_alert_days, etc.), Postgres refusait le remplacement
-- ("cannot change name of view column"). On supprime la vue et on la
-- recrée entièrement (CASCADE supprime dashboard_stats(), qui en dépend,
-- puis on la recrée aussi).
-- ============================================================================
drop view if exists v_contracts_delay cascade;

create view v_contracts_delay as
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

-- L'échec de la migration 0007 a probablement annulé toute la transaction,
-- y compris l'activation du temps réel — on la rejoue ici par sécurité.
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
