"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateUserRole } from "@/app/actions/org";
import type { AppRole } from "@/types/database";

const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Administrateur",
  gestionnaire: "Responsable / Gestionnaire",
  direction: "Direction / Superviseur",
  consultation: "Consultation",
};

export function RoleSelect({ profileId, role }: { profileId: string; role: AppRole }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <select
      defaultValue={role}
      disabled={loading}
      onChange={async (e) => {
        setLoading(true);
        await updateUserRole(profileId, e.target.value);
        setLoading(false);
        router.refresh();
      }}
      className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium disabled:opacity-60"
    >
      {Object.entries(ROLE_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
