"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateUserPermissions } from "@/app/actions/org";
import { PERMISSION_KEYS } from "@/lib/permissions";
import type { Profile } from "@/types/database";

const LABELS: Record<(typeof PERMISSION_KEYS)[number], string> = {
  contracts_write: "Saisir des marchés",
  org_write: "Gérer l'organisation",
  types_write: "Gérer les types",
  view_audit: "Voir l'audit",
};

function Row({ user }: { user: Profile }) {
  const router = useRouter();
  const [permissions, setPermissions] = useState<Record<string, boolean>>(user.extra_permissions ?? {});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function toggle(key: string, value: boolean) {
    const next = { ...permissions, [key]: value };
    setPermissions(next);
    setSaved(false);
    setLoading(true);
    await updateUserPermissions(user.id, next);
    setLoading(false);
    setSaved(true);
    router.refresh();
  }

  if (user.role === "admin") {
    return (
      <tr className="border-t border-border">
        <td className="px-4 py-2.5 font-semibold">{user.full_name}</td>
        <td colSpan={PERMISSION_KEYS.length} className="px-4 py-2.5 text-xs text-text-faint">
          Administrateur — toutes les permissions incluses par défaut.
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-t border-border">
      <td className="px-4 py-2.5">
        <div className="font-semibold">{user.full_name}</div>
        <div className="text-[11px] text-text-faint">{user.role}</div>
      </td>
      {PERMISSION_KEYS.map((key) => (
        <td key={key} className="px-4 py-2.5 text-center">
          <input
            type="checkbox"
            checked={Boolean(permissions[key])}
            disabled={loading}
            onChange={(e) => toggle(key, e.target.checked)}
          />
        </td>
      ))}
    </tr>
  );
}

export function PermissionsMatrix({ profiles }: { profiles: Profile[] }) {
  const visible = profiles.filter((p) => !p.archived);
  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-[14.5px] font-semibold">Permissions additionnelles par compte</h3>
        <p className="mt-0.5 text-xs text-text-muted">
          Accorde une capacité précise en plus du rôle de base, sans changer le rôle lui-même.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
              <th className="px-4 py-2.5">Utilisateur</th>
              {PERMISSION_KEYS.map((key) => (
                <th key={key} className="px-4 py-2.5 text-center">
                  {LABELS[key]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <Row key={p.id} user={p} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
