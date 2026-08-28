-- ============================================================================
-- Mpangi-PM — supprime uniquement les données de démonstration insérées par
-- supabase/seed.sql (identifiées par leurs codes/noms exacts), sans toucher
-- à vos vrais marchés, responsables ou services déjà saisis.
--
-- À exécuter dans Supabase → SQL Editor. Vérifiez d'abord ce qui sera
-- supprimé avec le SELECT ci-dessous si vous voulez être sûr(e).
-- ============================================================================

-- Aperçu avant suppression (facultatif) :
-- select code, title, status from contracts
--   where code in ('MP-2026-014','MP-2026-017','MP-2026-009','MP-2026-022',
--                  'MP-2026-003','MP-2026-026','MP-2026-028','MP-2026-030');

-- Les paiements, soumissionnaires, échéances, alertes et notifications liés
-- sont supprimés automatiquement (on delete cascade) ; le journal d'audit
-- correspondant est conservé mais détaché (contract_id devient NULL).
delete from contracts
  where code in (
    'MP-2026-014', 'MP-2026-017', 'MP-2026-009', 'MP-2026-022',
    'MP-2026-003', 'MP-2026-026', 'MP-2026-028', 'MP-2026-030'
  );

-- Fournisseurs de démonstration (créés uniquement comme soumissionnaires,
-- pas dans la table providers — rien à faire ici sauf si vous en avez
-- ajouté manuellement depuis /responsibles avec ces mêmes noms).
delete from providers
  where name in ('SOFRATEC Sarl', 'Groupe KIVU-BTP', 'Congo Routes & Ponts', 'Ets. Bomoyi Construction');

-- Responsables de démonstration — ne seront supprimés que s'ils ne sont
-- plus référencés par aucun marché restant (sinon la suppression échoue,
-- ce qui est le comportement voulu : signe qu'ils sont encore utilisés).
delete from responsibles
  where full_name in ('Jonas Kabongo', 'Nadine Mbuyi', 'Aimé Tshimanga', 'Patrick Ilunga', 'Rachel Mulumba');

-- Services de démonstration — décommentez si vous voulez aussi les
-- retirer (laissés par défaut : ce sont des catégories neutres que vous
-- réutiliserez probablement pour vos vrais services).
-- delete from departments where name in ('Infrastructures', 'Santé', 'Éducation', 'Énergie');
