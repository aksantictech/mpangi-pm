"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { STATUS_LABELS } from "@/lib/delays";
import type { Department, Provider, Responsible } from "@/types/database";

export function ContractFilters({
  departments,
  responsibles,
  providers,
}: {
  departments: Department[];
  responsibles: Responsible[];
  providers: Provider[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border p-3.5">
      <div className="flex min-w-[180px] flex-1 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs">
        <span className="text-text-faint">⌕</span>
        <input
          defaultValue={params.get("q") ?? ""}
          onChange={(e) => update("q", e.target.value)}
          placeholder="Code ou intitulé…"
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      <select
        defaultValue={params.get("status") ?? ""}
        onChange={(e) => update("status", e.target.value)}
        className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
      >
        <option value="">Tous les statuts</option>
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <select
        defaultValue={params.get("responsible") ?? ""}
        onChange={(e) => update("responsible", e.target.value)}
        className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
      >
        <option value="">Tous les responsables</option>
        {responsibles.map((r) => (
          <option key={r.id} value={r.id}>
            {r.full_name}
          </option>
        ))}
      </select>

      <select
        defaultValue={params.get("department") ?? ""}
        onChange={(e) => update("department", e.target.value)}
        className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
      >
        <option value="">Tous les services</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>

      <select
        defaultValue={params.get("filter") ?? ""}
        onChange={(e) => update("filter", e.target.value)}
        className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
      >
        <option value="">Toutes échéances</option>
        <option value="j7">≤ 7 jours</option>
        <option value="j15">≤ 15 jours</option>
        <option value="j30">≤ 30 jours</option>
        <option value="en_retard">En retard</option>
      </select>

      <span className="mx-1 h-5 w-px bg-border" aria-hidden />

      <select
        defaultValue={params.get("provider") ?? ""}
        onChange={(e) => update("provider", e.target.value)}
        className="cursor-pointer rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs"
      >
        <option value="">Tous les fournisseurs</option>
        {providers.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1.5 text-xs text-text-faint">
        <input
          type="number"
          min={0}
          defaultValue={params.get("amount_min") ?? ""}
          onChange={(e) => update("amount_min", e.target.value)}
          placeholder="Montant min"
          className="w-[110px] rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-text outline-none"
        />
        <span>–</span>
        <input
          type="number"
          min={0}
          defaultValue={params.get("amount_max") ?? ""}
          onChange={(e) => update("amount_max", e.target.value)}
          placeholder="Montant max"
          className="w-[110px] rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-text outline-none"
        />
      </div>
    </div>
  );
}
