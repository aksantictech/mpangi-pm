import { createClient } from "@/lib/supabase/server";
import { NewContractForm } from "@/components/NewContractForm";
import type { ContractType, Department, Provider, Responsible } from "@/types/database";

export default async function NewContractPage() {
  const supabase = createClient();
  const [{ data: departments }, { data: responsibles }, { data: contractTypes }, { data: providers }] =
    await Promise.all([
      supabase.from("departments").select("*").eq("active", true).order("name"),
      supabase.from("responsibles").select("*").eq("active", true).order("full_name"),
      supabase.from("contract_types").select("*").eq("active", true).order("name"),
      supabase.from("providers").select("*").eq("active", true).order("name"),
    ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Nouveau marché</h1>
        <p className="text-sm text-text-muted">Les champs marqués * sont obligatoires.</p>
      </div>
      <NewContractForm
        departments={(departments ?? []) as Department[]}
        responsibles={(responsibles ?? []) as Responsible[]}
        contractTypes={(contractTypes ?? []) as ContractType[]}
        providers={(providers ?? []) as Provider[]}
      />
    </div>
  );
}
