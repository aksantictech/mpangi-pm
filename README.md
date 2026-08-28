# Mpangi·PM

Application web légère (PWA) de suivi des marchés et des délais pour les
services de passation de marchés — conçue pour le contexte RDC (mobile-first,
faible connectivité). Voir le [cahier des charges](./docs/Cahier_des_charges_Suivi_Passation_Marches_RDC.docx)
et la [maquette interactive](./design/maquette.html) pour le détail fonctionnel.

**Documents** (dossier `docs/`) :
- [Guide utilisateur](./docs/Mpangi-PM_Guide_Utilisateur.docx) — mode d'emploi complet, écran par écran.
- [Prospectus](./docs/Mpangi-PM_Prospectus.docx) — présentation destinée aux clients.
- [Présentation PowerPoint](./docs/Mpangi-PM_Presentation.pptx) — support de démonstration.

Ces trois documents contiennent des encadrés « 📷 Capture d'écran à insérer » à
remplacer par de vraies captures de l'application avant diffusion.

**Stack** : Next.js 14 (App Router) + TypeScript · Supabase (PostgreSQL, Auth, RLS) · Tailwind CSS · Vercel.

## 1. Créer le projet Supabase

1. Sur [supabase.com](https://supabase.com), créez un nouveau projet (région proche, ex. Europe).
2. Dans **SQL Editor**, exécutez dans l'ordre :
   - `supabase/migrations/0001_init.sql` (tables, vues, RLS)
   - `supabase/migrations/0002_auth_and_alerts.sql` (profil auto, moteur d'alertes)
   - `supabase/migrations/0003_profile_and_storage.sql` (photo de profil, bucket `avatars`)
   - `supabase/migrations/0004_types_providers_admin.sql` (types de marché, fournisseurs,
     actif/archivé, prénom/nom, e-mail sur profils, bucket `providers`)
   - `supabase/migrations/0005_*.sql` à `0010_*.sql` (permissions par utilisateur, seuils
     d'alerte configurables, commentaires, rappels, journal d'audit enrichi, correctifs RLS)
   - **`supabase/migrations/0011_security_hardening.sql`** (indispensable avant mise en ligne :
     ferme 3 fonctions RPC qui étaient appelables sans authentification — voir section
     Sécurité ci-dessous)
   - optionnel : `supabase/seed.sql` (jeu de données de démonstration)
3. Dans **Project Settings → API**, récupérez `Project URL` et `anon public key`.
4. Activez **pg_cron** (Database → Extensions) puis planifiez le moteur d'alertes quotidien :
   ```sql
   select cron.schedule('mpangi-pm-daily-alerts', '0 5 * * *', 'select generate_alerts();');
   ```

## 2. Configurer le projet local

```bash
cp .env.example .env.local
# renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000), créez un compte via la page de connexion,
puis promouvez-le administrateur depuis Supabase (SQL Editor) :

```sql
update profiles set role = 'admin'
  where id = (select id from auth.users where email = 'vous@structure.cd');
```

## 3. Déployer sur Vercel

1. Poussez ce dépôt sur GitHub.
2. Sur [vercel.com](https://vercel.com) → **Add New Project** → importez le dépôt.
3. Renseignez les variables d'environnement `NEXT_PUBLIC_SUPABASE_URL` et
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → Environment Variables).
4. Déployez — Vercel détecte Next.js automatiquement (aucune configuration
   supplémentaire nécessaire).

## Structure du projet

```
app/
  login/                  page de connexion / inscription
  (app)/                  écrans protégés (redirigés vers /login sinon)
    dashboard/             tableau de bord (KPI, retards, échéances)
    contracts/             liste, création, détail d'un marché
    responsibles/          annuaire responsables & services
    notifications/         alertes générées par le moteur de délais
    admin/                  gestion des rôles utilisateurs
  actions/                Server Actions (create/update marché, paiements, etc.)
components/               UI partagée (chips de statut/délai, formulaires, shell)
lib/
  delays.ts               calcul des jours restants / retard (miroir de la vue SQL)
  format.ts                formatage montants/dates
  supabase/                clients Supabase (browser, server, middleware)
supabase/
  migrations/              schéma SQL, RLS, triggers, vue de délais, moteur d'alertes
  seed.sql                 données de démonstration
public/
  manifest.webmanifest, sw.js, offline.html   — PWA / mode hors-ligne
design/
  maquette.html            maquette interactive (référence visuelle)
```

## Modèle de données

`departments`, `responsibles`, `contracts`, `contract_responsibles`,
`contract_milestones`, `bidders` (soumissionnaires + gagnant), `payments`,
`alerts`, `notifications`, `audit_logs` — voir `supabase/migrations/0001_init.sql`
pour le détail des colonnes, contraintes et policies RLS par rôle
(`admin`, `gestionnaire`, `direction`, `consultation`).

Le calcul des délais (jours restants / retard, seuils 30-15-7 configurables
par service dans `alert_thresholds`) est fait par la vue SQL `v_contracts_delay`
et rejoué côté client par `lib/delays.ts` pour un affichage instantané pendant
la saisie ou hors connexion.

## Logo

Déposez votre fichier `public/brand/logo.svg` (ou `logo.png`) — il remplace
automatiquement le repère "M" animé par défaut sur la page de connexion et
dans la barre latérale, sans autre changement de code (voir `lib/brand.ts`
et `components/BrandMark.tsx`).

## Profil, mot de passe, photo, notifications

- `/settings` : modification du nom, du téléphone, de la photo de profil
  (stockée dans le bucket Supabase Storage `avatars`, créé par la migration
  0003) et changement de mot de passe.
- La cloche dans la barre supérieure affiche les notifications non lues
  (rafraîchies toutes les 60 s) avec accès direct au marché concerné.
- Le menu du profil (icône en haut à droite) donne accès à `/settings` et à
  la déconnexion.

## Administration

La page `/admin` (réservée au rôle `admin`) comprend :
- **Utilisateurs** — inviter (prénom, nom, e-mail, téléphone, service, rôle —
  nécessite `SUPABASE_SERVICE_ROLE_KEY`, sinon la personne crée son propre
  accès et vous lui attribuez juste un rôle), puis pour chacun : **Voir /
  Modifier** (détails complets + libellé de rôle personnalisé), **Désactiver
  / Activer**, **Archiver / Désarchiver** (masqué de la liste par défaut).
- **Types de marché** — catégories utilisées dans le formulaire "Nouveau
  marché" (activer/désactiver/supprimer).
- **Rôles & permissions** — matrice de référence des droits par rôle. Les 4
  rôles (`admin`, `gestionnaire`, `direction`, `consultation`) portent les
  droits d'accès réels (RLS) ; le **libellé de rôle personnalisé** par
  utilisateur permet de distinguer des "types" plus fins (ex. "Chef de
  projet Nord") sans toucher aux droits.
- **Journal d'audit** — historique global des actions, filtrable par type.
- **Sauvegardes** — rappel du fonctionnement des sauvegardes automatiques
  Supabase (Project Settings → Database → Backups) + export ponctuel d'un
  instantané JSON des données métier.

## Fournisseurs, responsables, services (page /responsibles)

- **Services** : modifier le nom, désactiver/réactiver ou supprimer (bloqué
  si encore référencé par un marché — désactivez plutôt).
- **Responsables** : mêmes actions, table complète avec fonction/service/contact.
- **Fournisseurs** : répertoire indépendant (nom, responsable, e-mail,
  téléphone, adresse, notes, logo via Supabase Storage `providers`). Utilisé
  pour préremplir automatiquement les soumissionnaires lors de la création
  d'un marché.

## Marché : création et fiche détaillée

- "Nouveau marché" : le champ Type/Catégorie est une liste déroulante gérée
  depuis Administration → Types de marché. Une section "Soumissionnaires"
  permet d'ajouter directement les fournisseurs ayant postulé (choisis dans
  le répertoire ou saisis manuellement) et de désigner le gagnant.
- La fiche détaillée d'un marché (clic depuis la liste ou le tableau de bord)
  réunit toutes les informations, paiements, soumissionnaires et historique,
  avec un bouton **Imprimer** (mise en page dédiée : menu et boutons masqués
  à l'impression).

## Mode hors-ligne / PWA

- `public/sw.js` met en cache les écrans essentiels (tableau de bord, liste des
  marchés) et sert `offline.html` en repli si le réseau est indisponible.
- L'indicateur en haut à droite de l'application reflète l'état de connexion
  en temps réel (`navigator.onLine`).
- Prochaine étape recommandée pour la Phase 4 (cf. cahier des charges) :
  file d'attente IndexedDB pour les créations/paiements saisis hors ligne,
  rejouée automatiquement à la reconnexion.

## Prochaines étapes suggérées

- Pièces jointes (devis, PV) via Supabase Storage.
- Notifications e-mail/SMS/WhatsApp (extension post-MVP).
- Rapports exportables en PDF en plus du CSV déjà disponible.
