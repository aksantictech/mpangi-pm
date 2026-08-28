import { createClient } from "@/lib/supabase/server";
import { StatusChip } from "@/components/StatusChip";
import { DelayChip } from "@/components/DelayChip";
import { KpiCard } from "@/components/KpiCard";
import { PrintButton } from "@/components/PrintButton";
import { ExportExcelButton } from "@/components/ExportExcelButton";
import { formatAmount, formatDate } from "@/lib/format";
import type { ContractWithDelay, DashboardStats } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user?.id).single();

  if (!me || !["admin", "direction"].includes(me.role)) {
    return (
      <div className="rounded-md border border-border bg-surface p-6 text-sm text-text-muted shadow-card">
        Ce rapport est réservé aux comptes Direction et Administrateur.
      </div>
    );
  }

  const [{ data: statsRows }, { data: contracts }] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase
      .from("v_contracts_delay")
      .select(
        "*, departments:department_id(name), responsibles:primary_responsible_id(full_name, phone, email), contract_types:category_id(name)"
      )
      .order("due_date", { ascending: true }),
  ]);

  const stats = (statsRows?.[0] as DashboardStats | undefined) ?? {
    total_contracts: 0,
    en_cours: 0,
    echeance_30j: 0,
    en_retard: 0,
    clotures: 0,
    amount_total: 0,
    amount_paid: 0,
    balance: 0,
  };

  const rows = (contracts ?? []) as ContractWithDelay[];
  const late = rows.filter((c) => c.delay_bucket === "en_retard").sort((a, b) => b.days_late - a.days_late);
  const watching = rows.filter((c) => ["pre_alerte", "alerte", "critique"].includes(c.delay_bucket));

  const today = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-border bg-surface p-5 shadow-card">
        <div>
          <h1 className="font-display text-xl font-semibold">Rapport global des marchés</h1>
          <p className="text-sm text-text-muted">Généré le {today} — vue destinée au pilotage et à la prise de décision.</p>
        </div>
        <div className="flex gap-2">
          <ExportExcelButton contracts={rows} filename={`mpangi-pm-rapport-global-${new Date().toISOString().slice(0, 10)}.xlsx`} />
          <PrintButton label="Imprimer / PDF" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total marchés" value={String(stats.total_contracts)} delta={`${stats.clotures} clôturés`} />
        <KpiCard label="Échéance ≤ 30 j" value={String(stats.echeance_30j)} tone="warn" />
        <KpiCard label="Marchés en retard" value={String(stats.en_retard)} tone="crit" delta="décision requise" />
        <KpiCard label="Solde restant à payer" value={formatAmount(stats.balance)} tone="warn" />
      </div>

      {late.length > 0 && (
        <div className="overflow-hidden rounded-md border border-crit-600 bg-surface shadow-card">
          <div className="border-b border-border bg-crit-100 px-4 py-3">
            <h3 className="text-[14.5px] font-semibold text-crit-600">
              ⚠ Marchés en retard nécessitant une décision ({late.length})
            </h3>
          </div>
          <div className="divide-y divide-border">
            {late.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <div>
                  <span className="font-mono text-xs text-text-faint">{c.code}</span>{" "}
                  <span className="font-semibold">{c.title}</span>
                  <div className="text-[11.5px] text-text-muted">
                    Resp. {c.responsibles?.full_name ?? "—"} · {c.departments?.name ?? "—"}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num font-semibold text-crit-600">{c.days_late} j de retard</span>
                  <span className="num text-text-muted">{formatAmount(c.balance, c.currency)} restant</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {watching.length > 0 && (
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border bg-warn-100 px-4 py-3">
            <h3 className="text-[14.5px] font-semibold text-warn-600">
              À surveiller dans les 30 prochains jours ({watching.length})
            </h3>
          </div>
          <div className="divide-y divide-border">
            {watching.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <div>
                  <span className="font-mono text-xs text-text-faint">{c.code}</span>{" "}
                  <span className="font-semibold">{c.title}</span>
                  <div className="text-[11.5px] text-text-muted">Resp. {c.responsibles?.full_name ?? "—"}</div>
                </div>
                <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-[14.5px] font-semibold">Détail de tous les marchés ({rows.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead>
              <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
                <th className="px-3 py-2.5">Code</th>
                <th className="px-3 py-2.5">Marché</th>
                <th className="px-3 py-2.5">Service</th>
                <th className="px-3 py-2.5">Responsable</th>
                <th className="px-3 py-2.5">Statut</th>
                <th className="px-3 py-2.5">Échéance</th>
                <th className="px-3 py-2.5">Montant total</th>
                <th className="px-3 py-2.5">Payé</th>
                <th className="px-3 py-2.5">Solde</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-xs text-text-muted">{c.code}</td>
                  <td className="px-3 py-2 font-medium">{c.title}</td>
                  <td className="px-3 py-2 text-text-muted">{c.departments?.name ?? "—"}</td>
                  <td className="px-3 py-2">
                    <div>{c.responsibles?.full_name ?? "—"}</div>
                    <div className="text-[11px] text-text-faint">{c.responsibles?.email ?? c.responsibles?.phone ?? ""}</div>
                  </td>
                  <td className="px-3 py-2">
                    <StatusChip status={c.status} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="num">{formatDate(c.due_date)}</div>
                    <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
                  </td>
                  <td className="num px-3 py-2">{formatAmount(c.amount_total, c.currency)}</td>
                  <td className="num px-3 py-2">{formatAmount(c.amount_paid, c.currency)}</td>
                  <td className="num px-3 py-2 font-semibold">{formatAmount(c.balance, c.currency)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-text-faint">
                    Aucun marché enregistré.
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
