import { createClient } from "@/lib/supabase/server";
import { NewContractForm } from "@/components/NewContractForm";
import type { Department, Responsible } from "@/types/database";

export default async function NewContractPage() {
  const supabase = createClient();
  const [{ data: departments }, { data: responsibles }] = await Promise.all([
    supabase.from("departments").select("*").order("name"),
    supabase.from("responsibles").select("*").order("full_name"),
  ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Nouveau marché</h1>
        <p className="text-sm text-text-muted">Les champs marqués * sont obligatoires.</p>
      </div>
      <NewContractForm departments={(departments ?? []) as Department[]} responsibles={(responsibles ?? []) as Responsible[]} />
    </div>
  );
}
