import { createClient } from "@/lib/supabase/server";
import { hasServiceRoleKey } from "@/lib/supabase/admin";
import { AdminTabs, type AuditRow } from "@/components/AdminTabs";
import type { ContractType, Department, Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: me } = await supabase.from("profiles").select("role").eq("id", user?.id).single();

  if (me?.role !== "admin") {
    return (
      <div className="rounded-md border border-border bg-surface p-6 text-sm text-text-muted shadow-card">
        Cette page est réservée aux administrateurs. Demandez à un administrateur de vous attribuer ce rôle si
        nécessaire.
      </div>
    );
  }

  const [{ data: profiles }, { data: departments }, { data: contractTypes }, { data: auditLogs }] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("departments").select("*").order("name"),
    supabase.from("contract_types").select("*").order("name"),
    supabase
      .from("audit_logs")
      .select("id, contract_id, action, created_at, details, contracts:contract_id(code, title), profiles:user_id(full_name)")
      .order("created_at", { ascending: false })
      .limit(150),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Administration</h1>
        <p className="text-sm text-text-muted">
          Utilisateurs, types de marché, rôles et permissions, journal d'audit, sauvegardes.
        </p>
      </div>

      <AdminTabs
        profiles={(profiles ?? []) as Profile[]}
        departments={(departments ?? []) as Department[]}
        contractTypes={(contractTypes ?? []) as ContractType[]}
        auditLogs={(auditLogs ?? []) as unknown as AuditRow[]}
        serviceRoleConfigured={hasServiceRoleKey()}
      />

      <div className="rounded-md border border-border bg-surface p-4 text-xs text-text-muted shadow-card">
        Les seuils d'alerte (par défaut 30 / 15 / 7 jours) se configurent dans la table{" "}
        <code className="rounded bg-surface-2 px-1 py-0.5 font-mono">alert_thresholds</code> de Supabase.
      </div>
    </div>
  );
}
