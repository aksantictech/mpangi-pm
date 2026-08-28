"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RoleSelect } from "@/components/RoleSelect";
import {
  updateUserDetails,
  updateUserRoleLabel,
  toggleUserActive,
  toggleUserArchived,
  updateUserPassword,
  updateUserPermissions,
  deleteUserAccount,
} from "@/app/actions/org";
import { PERMISSION_KEYS } from "@/lib/permissions";
import { formatDate } from "@/lib/format";
import type { Department, Profile } from "@/types/database";

const PERMISSION_LABELS: Record<(typeof PERMISSION_KEYS)[number], { label: string; hint: string }> = {
  contracts_write: { label: "Saisir des marchés", hint: "créer/modifier marchés, paiements, soumissionnaires" },
  org_write: { label: "Gérer l'organisation", hint: "services, responsables, fournisseurs" },
  types_write: { label: "Gérer les types de marché", hint: "liste déroulante Type/Catégorie" },
  view_audit: { label: "Voir le journal d'audit", hint: "onglet Administration → Journal d'audit" },
};

function UserRow({ user, departments }: { user: Profile; departments: Department[] }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    first_name: user.first_name ?? "",
    last_name: user.last_name ?? "",
    phone: user.phone ?? "",
    department_id: user.department_id ?? "",
  });
  const [roleLabel, setRoleLabel] = useState(user.custom_role_label ?? "");
  const [permissions, setPermissions] = useState<Record<string, boolean>>(user.extra_permissions ?? {});
  const [permissionsSaved, setPermissionsSaved] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordResult, setPasswordResult] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const input = "rounded-lg border border-border-strong bg-surface px-2 py-1 text-xs outline-none focus:border-brand-600";

  async function handleResetPassword() {
    setPasswordLoading(true);
    setPasswordError(null);
    setPasswordResult(null);
    const fd = new FormData();
    fd.set("password", newPassword);
    const result = await updateUserPassword(user.id, fd);
    setPasswordLoading(false);
    if (result.error) return setPasswordError(result.error);
    setPasswordResult(result.password ?? null);
    setNewPassword("");
  }

  async function saveDetails() {
    setLoading(true);
    setError(null);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.set(k, v));
    const result = await updateUserDetails(user.id, fd);
    if (!result.error) await updateUserRoleLabel(user.id, roleLabel);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  async function handleSavePermissions() {
    setLoading(true);
    setPermissionsSaved(false);
    await updateUserPermissions(user.id, permissions);
    setLoading(false);
    setPermissionsSaved(true);
    router.refresh();
  }

  async function handleToggleActive() {
    setLoading(true);
    await toggleUserActive(user.id, !user.active);
    setLoading(false);
    router.refresh();
  }

  async function handleToggleArchived() {
    setLoading(true);
    await toggleUserArchived(user.id, !user.archived);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (
      !confirm(
        `Supprimer définitivement le compte de ${user.full_name} (${user.email}) ?\n\nCette action est irréversible : la personne ne pourra plus se connecter. Les marchés déjà créés restent conservés.`
      )
    )
      return;
    setLoading(true);
    setError(null);
    const result = await deleteUserAccount(user.id);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  return (
    <>
      <tr className={`border-t border-border ${user.active ? "" : "opacity-50"}`}>
        <td className="px-4 py-2.5">
          <div className="font-semibold">{user.full_name}</div>
          <div className="text-[11px] text-text-faint">{user.email}</div>
        </td>
        <td className="px-4 py-2.5">
          <RoleSelect profileId={user.id} role={user.role} />
          {user.custom_role_label && <div className="mt-1 text-[11px] text-text-faint">{user.custom_role_label}</div>}
        </td>
        <td className="px-4 py-2.5">
          <div className="flex flex-wrap gap-1">
            {!user.active && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-faint">Désactivé</span>}
            {user.archived && <span className="rounded-full bg-warn-100 px-2 py-0.5 text-[10.5px] font-semibold text-warn-600">Archivé</span>}
            {user.active && !user.archived && <span className="rounded-full bg-ok-100 px-2 py-0.5 text-[10.5px] font-semibold text-ok-600">Actif</span>}
          </div>
        </td>
        <td className="num px-4 py-2.5 text-text-muted">{formatDate(user.created_at)}</td>
        <td className="px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <button onClick={() => setExpanded((v) => !v)} className="text-brand-600">
              {expanded ? "Fermer" : "Voir / Modifier"}
            </button>
            <button onClick={handleToggleActive} disabled={loading} className="text-warn-600">
              {user.active ? "Désactiver" : "Activer"}
            </button>
            <button onClick={handleToggleArchived} disabled={loading} className="text-crit-600">
              {user.archived ? "Désarchiver" : "Archiver"}
            </button>
            <button onClick={handleDelete} disabled={loading} className="text-crit-600">
              Supprimer
            </button>
          </div>
          {error && !expanded && <div className="mt-1 text-xs text-crit-600">{error}</div>}
        </td>
      </tr>
      {expanded && (
        <tr className="border-t border-border bg-brand-50">
          <td colSpan={5} className="px-4 py-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                Prénom
                <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className={input} />
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                Nom
                <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className={input} />
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                Téléphone
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} />
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-text-muted">
                Service
                <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className={input}>
                  <option value="">—</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-text-muted sm:col-span-2 lg:col-span-4">
                Libellé de rôle personnalisé (ex. "Chef de projet Nord")
                <input value={roleLabel} onChange={(e) => setRoleLabel(e.target.value)} className={input} placeholder="Optionnel" />
              </label>
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <button
                onClick={saveDetails}
                disabled={loading}
                className="rounded-lg bg-brand-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
              >
                {loading ? "Enregistrement…" : "Enregistrer"}
              </button>
              {error && <span className="text-xs text-crit-600">{error}</span>}
            </div>

            <div className="mt-4 border-t border-dashed border-border pt-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-faint">
                Rôle : <span className="lowercase text-text">{user.role}</span> — permissions additionnelles
              </div>
              <div className="mb-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PERMISSION_KEYS.map((key) => (
                  <label key={key} className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={Boolean(permissions[key])}
                      onChange={(e) => {
                        setPermissionsSaved(false);
                        setPermissions({ ...permissions, [key]: e.target.checked });
                      }}
                    />
                    <span>
                      <span className="font-medium">{PERMISSION_LABELS[key].label}</span>
                      <span className="block text-[10.5px] text-text-faint">{PERMISSION_LABELS[key].hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              <button
                onClick={handleSavePermissions}
                disabled={loading}
                className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-surface-2 disabled:opacity-60"
              >
                {loading ? "…" : "Enregistrer les permissions"}
              </button>
              {permissionsSaved && <span className="ml-2 text-xs text-ok-600">Enregistré.</span>}
            </div>

            <div className="mt-4 border-t border-dashed border-border pt-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-faint">
                Mot de passe
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nouveau mot de passe (vide = généré auto.)"
                  className={`${input} w-64 max-w-full`}
                />
                <button
                  onClick={handleResetPassword}
                  disabled={passwordLoading}
                  className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-surface-2 disabled:opacity-60"
                >
                  {passwordLoading ? "…" : "Réinitialiser le mot de passe"}
                </button>
              </div>
              {passwordError && <p className="mt-1.5 text-xs text-crit-600">{passwordError}</p>}
              {passwordResult && (
                <p className="mt-1.5 rounded-lg bg-ok-100 px-2.5 py-1.5 text-xs text-ok-600">
                  Nouveau mot de passe (affiché une seule fois — notez-le) :{" "}
                  <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[12.5px] text-text">{passwordResult}</code>
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function UsersManager({ users, departments }: { users: Profile[]; departments: Department[] }) {
  const [showArchived, setShowArchived] = useState(false);
  const visible = showArchived ? users : users.filter((u) => !u.archived);

  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs text-text-faint">{visible.length} utilisateur(s)</span>
        <label className="flex items-center gap-1.5 text-xs text-text-muted">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Afficher les archivés
        </label>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
            <th className="px-4 py-2.5">Utilisateur</th>
            <th className="px-4 py-2.5">Rôle</th>
            <th className="px-4 py-2.5">Statut</th>
            <th className="px-4 py-2.5">Inscrit le</th>
            <th className="px-4 py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((u) => (
            <UserRow key={u.id} user={u} departments={departments} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
