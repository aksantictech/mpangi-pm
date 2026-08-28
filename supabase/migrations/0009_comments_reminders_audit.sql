-- ============================================================================
-- Mpangi-PM — commentaires sur un marché, rappel au responsable, historique
-- plus complet
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Commentaires — fil de discussion libre sur un marché, distinct du champ
-- "Observations" (qui reste la note officielle unique).
-- ----------------------------------------------------------------------------
create table contract_comments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts (id) on delete cascade,
  user_id uuid references profiles (id),
  message text not null,
  created_at timestamptz not null default now()
);

create index contract_comments_contract_idx on contract_comments (contract_id, created_at);

alter table contract_comments enable row level security;

create policy "contract_comments_select" on contract_comments
  for select using (auth.role() = 'authenticated');
create policy "contract_comments_insert_own" on contract_comments
  for insert with check (auth.uid() = user_id);
create policy "contract_comments_delete_own_or_admin" on contract_comments
  for delete using (auth.uid() = user_id or current_role_name() = 'admin');

-- Un commentaire ajoute automatiquement une ligne au journal d'audit.
create or replace function log_comment_added()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs (contract_id, user_id, action, details)
    values (new.contract_id, new.user_id, 'commentaire_ajoute', jsonb_build_object('extrait', left(new.message, 140)));
  return new;
end;
$$;

create trigger contract_comments_audit
  after insert on contract_comments
  for each row execute function log_comment_added();

-- ----------------------------------------------------------------------------
-- Historique plus complet : capture aussi le titre, la catégorie et les
-- observations (en plus du statut, du responsable et des dates/montants
-- déjà suivis).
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

  if new.title is distinct from old.title or new.category_id is distinct from old.category_id then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, auth.uid(), 'modification_intitule_categorie',
        jsonb_build_object('title', new.title, 'category_id', new.category_id));
  end if;

  if new.notes is distinct from old.notes then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.id, auth.uid(), 'modification_observations', jsonb_build_object('extrait', left(coalesce(new.notes, ''), 140)));
  end if;

  return new;
end;
$$;

-- Soumissionnaire ajouté / gagnant désigné → journal d'audit.
create or replace function log_bidder_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.contract_id, auth.uid(), 'soumissionnaire_ajoute', jsonb_build_object('company_name', new.company_name));
    return new;
  end if;

  if new.is_winner and not old.is_winner then
    insert into audit_logs (contract_id, user_id, action, details)
      values (new.contract_id, auth.uid(), 'gagnant_designe', jsonb_build_object('company_name', new.company_name));
  end if;

  return new;
end;
$$;

create trigger bidders_audit
  after insert or update on bidders
  for each row execute function log_bidder_changes();

-- ----------------------------------------------------------------------------
-- Temps réel sur les commentaires et le journal d'audit, pour que
-- l'historique et les discussions se rafraîchissent chez tout le monde.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'contract_comments'
  ) then
    alter publication supabase_realtime add table contract_comments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'audit_logs'
  ) then
    alter publication supabase_realtime add table audit_logs;
  end if;
end $$;
