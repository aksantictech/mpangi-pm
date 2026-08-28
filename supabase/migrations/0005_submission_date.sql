-- ============================================================================
-- Mpangi-PM — date de soumission de l'offre
-- ============================================================================
alter table contracts add column if not exists submission_date date;

comment on column contracts.launch_date is 'Date de lancement de l''offre (appel d''offres)';
comment on column contracts.submission_date is 'Date de soumission de l''offre par les fournisseurs';
comment on column contracts.signature_date is 'Date de signature du contrat';
comment on column contracts.due_date is 'Échéance contractuelle';
