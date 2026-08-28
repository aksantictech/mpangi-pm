import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusChip } from "@/components/StatusChip";
import { DelayChip } from "@/components/DelayChip";
import { ContractFilters } from "@/components/ContractFilters";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { formatAmount } from "@/lib/format";
import type { ContractStatus, ContractWithDelay, Department, Provider, Responsible } from "@/types/database";

export const dynamic = "force-dynamic";

const THRESHOLD_FILTERS: Record<string, (c: ContractWithDelay) => boolean> = {
  j7: (c) => c.days_remaining >= 0 && c.days_remaining <= 7,
  j15: (c) => c.days_remaining >= 0 && c.days_remaining <= 15,
  j30: (c) => c.days_remaining >= 0 && c.days_remaining <= 30,
  en_retard: (c) => c.delay_bucket === "en_retard",
};

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const supabase = createClient();

  const [{ data: contracts }, { data: departments }, { data: responsibles }, { data: providers }] = await Promise.all([
    supabase
      .from("v_contracts_delay")
      .select(
        "*, departments:department_id(id, name), responsibles:primary_responsible_id(id, full_name), bidders(company_name, is_winner, provider_id)"
      )
      .order("due_date", { ascending: true }),
    supabase.from("departments").select("*").order("name"),
    supabase.from("responsibles").select("*").order("full_name"),
    supabase.from("providers").select("*").order("name"),
  ]);

  let rows = (contracts ?? []) as (ContractWithDelay & {
    bidders: { company_name: string; is_winner: boolean; provider_id: string | null }[];
  })[];

  if (searchParams.q) {
    const q = searchParams.q.toLowerCase();
    rows = rows.filter((c) => c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q));
  }
  if (searchParams.status) {
    rows = rows.filter((c) => c.status === (searchParams.status as ContractStatus));
  }
  if (searchParams.responsible) {
    rows = rows.filter((c) => c.primary_responsible_id === searchParams.responsible);
  }
  if (searchParams.department) {
    rows = rows.filter((c) => c.department_id === searchParams.department);
  }
  if (searchParams.filter && THRESHOLD_FILTERS[searchParams.filter]) {
    rows = rows.filter(THRESHOLD_FILTERS[searchParams.filter]);
  }
  if (searchParams.provider) {
    rows = rows.filter((c) => c.bidders?.some((b) => b.provider_id === searchParams.provider));
  }
  if (searchParams.amount_min) {
    const min = Number(searchParams.amount_min);
    if (!Number.isNaN(min)) rows = rows.filter((c) => c.amount_total >= min);
  }
  if (searchParams.amount_max) {
    const max = Number(searchParams.amount_max);
    if (!Number.isNaN(max)) rows = rows.filter((c) => c.amount_total <= max);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold">Marchés</h1>
          <p className="text-sm text-text-muted">{rows.length} marché(s) · recherche, filtres et export</p>
        </div>
        <Link
          href="/contracts/new"
          className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-white hover:bg-brand-solid-hover"
        >
          + Nouveau marché
        </Link>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <ContractFilters
          departments={(departments ?? []) as Department[]}
          responsibles={(responsibles ?? []) as Responsible[]}
          providers={(providers ?? []) as Provider[]}
        />
        <div className="flex items-center px-3.5 pt-3.5">
          <ExportCsvButton contracts={rows} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Marché</th>
                <th className="px-4 py-2.5">Responsable</th>
                <th className="px-4 py-2.5">Statut</th>
                <th className="px-4 py-2.5">Échéance</th>
                <th className="px-4 py-2.5">Montant total</th>
                <th className="px-4 py-2.5">Montant payé</th>
                <th className="px-4 py-2.5">Soumissionnaire retenu</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const winner = c.bidders?.find((b) => b.is_winner);
                return (
                  <tr key={c.id} className="border-t border-border hover:bg-surface-2">
                    <td className="px-4 py-2.5 font-mono text-xs text-text-muted">{c.code}</td>
                    <td className="px-4 py-2.5">
                      <Link href={`/contracts/${c.id}`} className="font-semibold hover:text-brand-600">
                        {c.title}
                      </Link>
                      <div className="text-[11.5px] text-text-faint">{c.departments?.name}</div>
                    </td>
                    <td className="px-4 py-2.5">{c.responsibles?.full_name}</td>
                    <td className="px-4 py-2.5">
                      <StatusChip status={c.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
                    </td>
                    <td className="num px-4 py-2.5">{formatAmount(c.amount_total, c.currency)}</td>
                    <td className="px-4 py-2.5">
                      <div className="num">{formatAmount(c.amount_paid, c.currency)}</div>
                      <div className="num text-[11px] text-text-faint">solde {formatAmount(c.balance, c.currency)}</div>
                    </td>
                    <td className="px-4 py-2.5">{winner?.company_name ?? "—"}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-text-faint">
                    Aucun marché ne correspond à ces critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
