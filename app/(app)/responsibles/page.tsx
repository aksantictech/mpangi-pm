import { createClient } from "@/lib/supabase/server";
import { AddResponsibleForm, AddDepartmentForm } from "@/components/OrgForms";
import type { Department, Responsible } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ResponsiblesPage() {
  const supabase = createClient();
  const [{ data: responsibles }, { data: departments }] = await Promise.all([
    supabase.from("responsibles").select("*, departments:department_id(name)").order("full_name"),
    supabase.from("departments").select("*").order("name"),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-xl font-semibold">Responsables &amp; services</h1>
        <p className="text-sm text-text-muted">Annuaire des personnes pouvant être désignées responsables d'un marché.</p>
      </div>

      <div className="rounded-md border border-border bg-surface p-4 shadow-card">
        <h3 className="mb-2 text-[13px] font-semibold">Services / directions</h3>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(departments ?? []).map((d) => (
            <span key={d.id} className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium">
              {d.name}
            </span>
          ))}
        </div>
        <AddDepartmentForm />
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <div className="border-b border-border p-4">
          <h3 className="mb-2.5 text-[13px] font-semibold">Ajouter un responsable</h3>
          <AddResponsibleForm departments={(departments ?? []) as Department[]} />
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
              <th className="px-4 py-2.5">Nom</th>
              <th className="px-4 py-2.5">Fonction</th>
              <th className="px-4 py-2.5">Service</th>
              <th className="px-4 py-2.5">Contact</th>
            </tr>
          </thead>
          <tbody>
            {((responsibles ?? []) as (Responsible & { departments: { name: string } | null })[]).map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2.5 font-semibold">{r.full_name}</td>
                <td className="px-4 py-2.5 text-text-muted">{r.function_title ?? "—"}</td>
                <td className="px-4 py-2.5">{r.departments?.name ?? "—"}</td>
                <td className="px-4 py-2.5 text-text-muted">{[r.phone, r.email].filter(Boolean).join(" · ") || "—"}</td>
              </tr>
            ))}
            {(!responsibles || responsibles.length === 0) && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-text-faint">
                  Aucun responsable enregistré pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
