import { createClient } from "@/lib/supabase/server";
import { RoleSelect } from "@/components/RoleSelect";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/types/database";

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

  const { data: profiles } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Administration</h1>
        <p className="text-sm text-text-muted">Gestion des utilisateurs et des rôles d'accès.</p>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
              <th className="px-4 py-2.5">Nom</th>
              <th className="px-4 py-2.5">Rôle</th>
              <th className="px-4 py-2.5">Inscrit le</th>
            </tr>
          </thead>
          <tbody>
            {((profiles ?? []) as Profile[]).map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2.5 font-semibold">{p.full_name}</td>
                <td className="px-4 py-2.5">
                  <RoleSelect profileId={p.id} role={p.role} />
                </td>
                <td className="num px-4 py-2.5 text-text-muted">{formatDate(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-border bg-surface p-4 text-xs text-text-muted shadow-card">
        Les seuils d'alerte (par défaut 30 / 15 / 7 jours) se configurent dans la table{" "}
        <code className="rounded bg-surface-2 px-1 py-0.5 font-mono">alert_thresholds</code> de Supabase. Le calcul des
        jours restants/retard et la génération des alertes sont automatiques (voir <code className="rounded bg-surface-2 px-1 py-0.5 font-mono">supabase/migrations</code>).
      </div>
    </div>
  );
}
