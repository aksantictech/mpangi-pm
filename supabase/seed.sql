-- ============================================================================
-- Mpangi-PM — jeu de données de démonstration
-- À exécuter après les migrations. Créez d'abord un utilisateur via la page
-- /login (inscription) puis exécutez la requête tout en bas pour le
-- promouvoir "admin".
-- ============================================================================

insert into departments (name) values
  ('Infrastructures'), ('Santé'), ('Éducation'), ('Énergie')
on conflict (name) do nothing;

with d as (select id, name from departments)
insert into responsibles (full_name, function_title, department_id, phone, email)
select v.full_name, v.function_title, d.id, v.phone, v.email
from (values
  ('Jonas Kabongo', 'Chef de projet infrastructures', 'Infrastructures', '+243 970 000 001', 'j.kabongo@mpangi.cd'),
  ('Nadine Mbuyi', 'Responsable achats santé', 'Santé', '+243 970 000 002', 'n.mbuyi@mpangi.cd'),
  ('Aimé Tshimanga', 'Responsable éducation', 'Éducation', '+243 970 000 003', 'a.tshimanga@mpangi.cd'),
  ('Patrick Ilunga', 'Responsable énergie', 'Énergie', '+243 970 000 004', 'p.ilunga@mpangi.cd'),
  ('Rachel Mulumba', 'Chargée de suivi', 'Éducation', '+243 970 000 005', 'r.mulumba@mpangi.cd')
) as v(full_name, function_title, department_name, phone, email)
join d on d.name = v.department_name;

with resp as (select id, full_name from responsibles), dep as (select id, name from departments)
insert into contracts (code, title, description, category, department_id, primary_responsible_id,
  launch_date, signature_date, due_date, duration_days, amount_total, currency, status)
select
  v.code, v.title, v.description, v.category, dep.id, resp.id,
  v.launch_date, v.signature_date, v.due_date, v.duration_days, v.amount_total, v.currency::contract_currency, v.status::contract_status
from (values
  ('MP-2026-014', 'Réhabilitation route Kinshasa–Matadi (tronçon 3)', 'Travaux de réfection de la chaussée sur 12 km.', 'Travaux publics', 'Infrastructures', 'Jonas Kabongo', date '2026-02-03', date '2026-02-18', date '2026-07-28', 160, 312000, 'USD', 'en_retard'),
  ('MP-2026-017', 'Fourniture mobilier scolaire — Zone Nord', 'Tables-bancs et armoires pour 6 écoles.', 'Fournitures', 'Éducation', 'Rachel Mulumba', date '2026-06-01', date '2026-06-10', date '2026-09-14', 90, 18400, 'USD', 'a_surveiller'),
  ('MP-2026-009', 'Fourniture équipements — Hôpital Général de Référence', 'Lits médicalisés et matériel de stérilisation.', 'Fournitures', 'Santé', 'Nadine Mbuyi', date '2026-03-15', date '2026-03-28', date '2026-08-05', 120, 87500, 'USD', 'en_retard'),
  ('MP-2026-022', 'Construction latrines — 6 écoles primaires', 'Blocs sanitaires conformes aux normes EHA.', 'Travaux publics', 'Éducation', 'Aimé Tshimanga', date '2026-05-02', date '2026-05-12', date '2026-10-20', 130, 41000, 'USD', 'en_cours'),
  ('MP-2026-003', 'Maintenance groupes électrogènes régionaux', 'Contrat de maintenance préventive et corrective.', 'Services', 'Énergie', 'Patrick Ilunga', date '2026-01-10', date '2026-01-20', date '2026-08-13', 200, 54200, 'USD', 'en_retard'),
  ('MP-2026-026', 'Réfection bâtiment administratif provincial', 'Peinture, toiture et électricité.', 'Travaux publics', 'Infrastructures', 'Jonas Kabongo', date '2025-11-01', date '2025-11-15', date '2026-03-01', 100, 122000, 'USD', 'cloture'),
  ('MP-2026-028', 'Étude de faisabilité — extension réseau eau potable', 'Étude technique préalable.', 'Études', 'Infrastructures', 'Rachel Mulumba', null, null, date '2026-12-01', 45, 0, 'USD', 'brouillon'),
  ('MP-2026-030', 'Fourniture carburant — parc automobile', 'Approvisionnement trimestriel.', 'Fournitures', 'Énergie', 'Patrick Ilunga', date '2026-04-01', date '2026-04-10', date '2026-09-18', 60, 33000, 'USD', 'suspendu')
) as v(code, title, description, category, department_name, resp_name, launch_date, signature_date, due_date, duration_days, amount_total, currency, status)
join dep on dep.name = v.department_name
join resp on resp.full_name = v.resp_name;

-- paiements (déclenchent la mise à jour automatique du solde)
insert into payments (contract_id, amount, payment_date, note)
select id, 216000, date '2026-05-30', 'Avance + décompte n°1' from contracts where code = 'MP-2026-014';
insert into payments (contract_id, amount, payment_date, note)
select id, 65000, date '2026-06-20', 'Décompte n°1' from contracts where code = 'MP-2026-009';
insert into payments (contract_id, amount, payment_date, note)
select id, 122000, date '2026-02-20', 'Solde final' from contracts where code = 'MP-2026-026';

-- soumissionnaires et gagnant
insert into bidders (contract_id, company_name, contact_name, phone, email, offer_amount, is_winner)
select id, v.company_name, v.contact_name, v.phone, v.email, v.offer_amount, v.is_winner
from contracts, (values
  ('SOFRATEC Sarl', 'Didier Kasongo', '+243 970 112 345', 'd.kasongo@sofratec.cd', 312000, true),
  ('Groupe KIVU-BTP', 'Espérance Mwamba', '+243 992 445 210', 'contact@kivubtp.cd', 338500, false),
  ('Congo Routes & Ponts', 'Fabrice Lumbala', '+243 815 660 771', 'f.lumbala@crp-rdc.com', 356900, false),
  ('Ets. Bomoyi Construction', 'Grâce Ndaya', '+243 819 003 288', 'soumissions@bomoyi.cd', 329000, false)
) as v(company_name, contact_name, phone, email, offer_amount, is_winner)
where contracts.code = 'MP-2026-014';

-- ============================================================================
-- Une fois inscrit(e) via /login, exécutez ceci (remplacez l'e-mail) pour
-- devenir administrateur :
--
-- update profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'vous@example.com');
-- ============================================================================
