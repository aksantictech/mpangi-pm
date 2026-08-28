"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CreateUserForm } from "@/components/CreateUserForm";
import { UsersManager } from "@/components/UsersManager";
import { ContractTypesManager } from "@/components/ContractTypesManager";
import { PermissionsMatrix } from "@/components/PermissionsMatrix";
import { AlertThresholdsManager } from "@/components/AlertThresholdsManager";
import { BackupExportButton } from "@/components/BackupExportButton";
import { formatDate } from "@/lib/format";
import type { ContractType, Department, Profile } from "@/types/database";

interface ThresholdRow {
  department_id: string | null;
  pre_alert_days: number;
  alert_days: number;
  critical_days: number;
}

export type AuditRow = {
  id: string;
  contract_id: string | null;
  action: string;
  created_at: string;
  details: Record<string, unknown> | null;
  contracts: { code: string; title: string } | null;
  profiles: { full_name: string } | null;
};

const ACTION_LABELS: Record<string, string> = {
  marche_cree: "Marché créé",
  changement_statut: "Changement de statut",
  changement_responsable: "Changement de responsable",
  modification_dates_montants: "Modification des dates ou montants",
  modification_intitule_categorie: "Intitulé ou catégorie modifié(e)",
  modification_observations: "Observations modifiées",
  paiement_enregistre: "Paiement enregistré",
  soumissionnaire_ajoute: "Soumissionnaire ajouté",
  gagnant_designe: "Gagnant désigné",
  rappel_envoye: "Rappel envoyé au responsable",
  commentaire_ajoute: "Commentaire ajouté",
};

const PERMISSIONS: { role: string; label: string; rights: string[] }[] = [
  {
    role: "admin",
    label: "Administrateur",
    rights: [
      "Paramétrage complet (utilisateurs, rôles, services, types, seuils d'alerte)",
      "Créer, modifier, supprimer tout marché",
      "Consultation globale, exports, journal d'audit",
    ],
  },
  {
    role: "gestionnaire",
    label: "Responsable / Gestionnaire",
    rights: [
      "Créer ou modifier les marchés qui lui sont confiés",
      "Mettre à jour l'avancement, les paiements, les soumissionnaires",
      "Consulter le tableau de bord et ses notifications",
    ],
  },
  {
    role: "direction",
    label: "Direction / Superviseur",
    rights: [
      "Consulter le tableau de bord, les retards, montants et responsables",
      "Consulter les rapports et le journal d'audit",
      "Ne peut pas modifier les marchés",
    ],
  },
  {
    role: "consultation",
    label: "Consultation",
    rights: ["Lecture seule des informations autorisées", "Aucune création ni modification"],
  },
];

export function AdminTabs({
  profiles,
  departments,
  contractTypes,
  auditLogs,
  serviceRoleConfigured,
  thresholds,
}: {
  profiles: Profile[];
  departments: Department[];
  contractTypes: ContractType[];
  auditLogs: AuditRow[];
  serviceRoleConfigured: boolean;
  thresholds: ThresholdRow[];
}) {
  const [tab, setTab] = useState<"users" | "types" | "roles" | "thresholds" | "audit" | "backups">("users");
  const [auditFilter, setAuditFilter] = useState("");

  const TABS: { key: typeof tab; label: string }[] = [
    { key: "users", label: "Utilisateurs" },
    { key: "types", label: "Types de marché" },
    { key: "roles", label: "Rôles & permissions" },
    { key: "thresholds", label: "Seuils d'alerte" },
    { key: "audit", label: "Journal d'audit" },
    { key: "backups", label: "Sauvegardes" },
  ];

  const filteredLogs = useMemo(
    () => (auditFilter ? auditLogs.filter((l) => l.action === auditFilter) : auditLogs),
    [auditLogs, auditFilter]
  );
  const actionTypes = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.action))), [auditLogs]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-t-lg px-3.5 py-2 text-sm font-semibold ${
              tab === t.key ? "border-b-2 border-brand-600 text-brand-600" : "text-text-muted"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <div className="flex flex-col gap-3">
          <div className="rounded-md border border-border bg-surface p-4 shadow-card">
            <h3 className="mb-2.5 text-[13px] font-semibold">Créer un utilisateur</h3>
            <CreateUserForm serviceRoleConfigured={serviceRoleConfigured} departments={departments} />
          </div>
          <UsersManager users={profiles} departments={departments} />
        </div>
      )}

      {tab === "types" && <ContractTypesManager types={contractTypes} />}

      {tab === "roles" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PERMISSIONS.map((p) => (
            <div key={p.role} className="rounded-md border border-border bg-surface p-4 shadow-card">
              <h3 className="mb-2 text-[13.5px] font-semibold">{p.label}</h3>
              <ul className="flex flex-col gap-1.5">
                {p.rights.map((r) => (
                  <li key={r} className="flex items-start gap-2 text-xs text-text-muted">
                    <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-brand-600" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="rounded-md border border-border bg-brand-50 p-4 text-xs text-text-muted sm:col-span-2">
            Les 4 rôles ci-dessus portent les droits d'accès de base. Le tableau ci-dessous permet d'accorder des
            capacités précises en plus, sans changer le rôle ; pour distinguer des "types d'utilisateurs" à l'affichage
            (ex. "Chef de projet Nord"), utilisez le <strong>libellé de rôle personnalisé</strong> dans l'onglet
            Utilisateurs → Voir / Modifier.
          </div>
          <div className="sm:col-span-2">
            <PermissionsMatrix profiles={profiles} />
          </div>
        </div>
      )}

      {tab === "thresholds" && <AlertThresholdsManager departments={departments} thresholds={thresholds} />}

      {tab === "audit" && (
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border p-3">
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
            >
              <option value="">Tous les types d'action</option>
              {actionTypes.map((a) => (
                <option key={a} value={a}>
                  {ACTION_LABELS[a] ?? a}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2 p-4">
            {filteredLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 border-b border-dashed border-border pb-2.5 last:border-0">
                <div className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brand-600" />
                <div className="flex-1 text-xs">
                  <span className="font-semibold text-text">{ACTION_LABELS[log.action] ?? log.action}</span>
                  {log.contracts && log.contract_id && (
                    <>
                      {" · "}
                      <Link href={`/contracts/${log.contract_id}`} className="text-brand-600">
                        {log.contracts.code}
                      </Link>
                    </>
                  )}
                  <div className="text-text-faint">
                    {formatDate(log.created_at)}
                    {log.profiles?.full_name ? ` · ${log.profiles.full_name}` : ""}
                  </div>
                </div>
              </div>
            ))}
            {filteredLogs.length === 0 && <p className="text-sm text-text-faint">Aucune action enregistrée pour ce filtre.</p>}
          </div>
        </div>
      )}

      {tab === "backups" && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-card">
          <p className="text-sm text-text-muted">
            Supabase effectue des sauvegardes automatiques de la base de données (quotidiennes, ou Point-in-Time
            Recovery selon votre offre) — restauration à faire depuis <em>Project Settings → Database → Backups</em>{" "}
            du tableau de bord Supabase. En complément, exportez ici un instantané JSON des données métier pour un
            archivage local ponctuel.
          </p>
          <BackupExportButton />
        </div>
      )}
    </div>
  );
}
