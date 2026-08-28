-- ============================================================================
-- Mpangi-PM — note/évaluation des fournisseurs (1 à 5), pour repérer en un
-- coup d'œil les fournisseurs fiables lors du choix d'un soumissionnaire.
-- ============================================================================

alter table providers
  add column if not exists rating smallint check (rating between 1 and 5);
