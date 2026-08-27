import { createClient } from "@/lib/supabase/server";
import { AddResponsibleForm, AddDepartmentForm } from "@/components/OrgForms";
import { DepartmentsManager } from "@/components/DepartmentsManager";
import { ResponsiblesManager } from "@/components/ResponsiblesManager";
import { ProvidersManager } from "@/components/ProvidersManager";
import type { Department, Provider, Responsible } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ResponsiblesPage() {
  const supabase = createClient();
  const [{ data: responsibles }, { data: departments }, { data: providers }] = await Promise.all([
    supabase.from("responsibles").select("*, departments:department_id(name)").order("full_name"),
    supabase.from("departments").select("*").order("name"),
    supabase.from("providers").select("*").order("name"),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-xl font-semibold">Responsables, services &amp; fournisseurs</h1>
        <p className="text-sm text-text-muted">Annuaire des personnes et organismes liés aux marchés.</p>
      </div>

      <div className="rounded-md border border-border bg-surface p-4 shadow-card">
        <h3 className="mb-2 text-[13px] font-semibold">Services / directions</h3>
        <div className="mb-3">
          <DepartmentsManager departments={(departments ?? []) as Department[]} />
        </div>
        <AddDepartmentForm />
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <div className="border-b border-border p-4">
          <h3 className="mb-2.5 text-[13px] font-semibold">Ajouter un responsable</h3>
          <AddResponsibleForm departments={(departments ?? []) as Department[]} />
        </div>
        <ResponsiblesManager
          responsibles={
            (responsibles ?? []) as (Responsible & { departments: { name: string } | null })[]
          }
          departments={(departments ?? []) as Department[]}
        />
      </div>

      <div>
        <h2 className="mb-2.5 font-display text-lg font-semibold">Fournisseurs</h2>
        <ProvidersManager providers={(providers ?? []) as Provider[]} />
      </div>
    </div>
  );
}
