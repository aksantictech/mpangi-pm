import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatAmount, formatDate } from "@/lib/format";
import { DelayChip } from "@/components/DelayChip";
import { KpiCard } from "@/components/KpiCard";
import { DashboardExplorer } from "@/components/DashboardExplorer";
import type { ContractWithDelay, DashboardStats } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user?.id).single();

  const [{ data: statsRows }, { data: contracts }, { data: bidderRows }] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase
      .from("v_contracts_delay")
      .select(
        "*, departments:department_id(id, name), responsibles:primary_responsible_id(id, full_name, profile_id), contract_types:category_id(id, name)"
      )
      .order("due_date", { ascending: true }),
    supabase.from("bidders").select("company_name, is_winner"),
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

  const late = rows
    .filter((c) => c.delay_bucket === "en_retard")
    .sort((a, b) => b.days_late - a.days_late)
    .slice(0, 5);

  const upcoming = rows
    .filter((c) => ["pre_alerte", "alerte", "critique"].includes(c.delay_bucket))
    .sort((a, b) => a.days_remaining - b.days_remaining)
    .slice(0, 5);

  const STATUS_ORDER: { key: string; label: string; color: string }[] = [
    { key: "en_cours", label: "En cours", color: "bg-brand-600" },
    { key: "a_surveiller", label: "À surveiller", color: "bg-warn-600" },
    { key: "en_retard", label: "En retard", color: "bg-crit-600" },
    { key: "cloture", label: "Clôturé", color: "bg-ok-600" },
    { key: "suspendu", label: "Suspendu", color: "bg-neutral2-600" },
    { key: "brouillon", label: "Brouillon", color: "bg-text-faint" },
  ];
  const total = rows.length || 1;

  // Indicateurs calculés à partir des nouveaux champs du formulaire marché :
  // type/catégorie, date de soumission de l'offre, soumissionnaires.
  const byType = new Map<string, number>();
  for (const c of rows) {
    const label = c.contract_types?.name ?? "Non catégorisé";
    byType.set(label, (byType.get(label) ?? 0) + 1);
  }
  const typeDistribution = Array.from(byType.entries()).sort((a, b) => b[1] - a[1]);

  function avgDays(pairs: [string | null, string | null][]): number | null {
    const diffs = pairs
      .filter((p): p is [string, string] => Boolean(p[0] && p[1]))
      .map(([a, b]) => (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000)
      .filter((d) => Number.isFinite(d) && d >= 0);
    if (diffs.length === 0) return null;
    return Math.round(diffs.reduce((s, d) => s + d, 0) / diffs.length);
  }

  const avgLaunchToSubmission = avgDays(rows.map((c) => [c.launch_date, c.submission_date]));
  const avgSubmissionToSignature = avgDays(rows.map((c) => [c.submission_date, c.signature_date]));

  const providerCounts = new Map<string, { total: number; won: number }>();
  for (const b of bidderRows ?? []) {
    const entry = providerCounts.get(b.company_name) ?? { total: 0, won: 0 };
    entry.total += 1;
    if (b.is_winner) entry.won += 1;
    providerCounts.set(b.company_name, entry);
  }
  const topProviders = Array.from(providerCounts.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 5);

  const role = me?.role ?? "consultation";
  const mine = role === "gestionnaire" ? rows.filter((c) => c.responsibles?.profile_id === user?.id) : [];

  const SUBTITLES: Record<string, string> = {
    admin: "Vue globale de tous les marchés — pilotage et supervision",
    direction: "Vue globale des marchés en cours, retards et montants",
    gestionnaire: "Vos marchés et la vue d'ensemble du service",
    consultation: "Vue en lecture seule des marchés en cours",
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-xl font-semibold">Tableau de bord</h1>
        <p className="text-sm text-text-muted">{SUBTITLES[role] ?? SUBTITLES.consultation}</p>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-brand-100 bg-brand-50 p-3 text-[12.5px] text-brand-900">
        ⓘ Cette vue reste consultable hors connexion : les derniers marchés sont mis en cache sur l'appareil et se
        synchronisent dès le retour du réseau.
      </div>

      {role === "gestionnaire" && (
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border px-4 py-3">
            <h3 className="text-[14.5px] font-semibold">Mes marchés ({mine.length})</h3>
          </div>
          {mine.length === 0 ? (
            <p className="px-4 py-6 text-sm text-text-faint">Aucun marché ne vous est actuellement assigné.</p>
          ) : (
            mine.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                href={`/contracts/${c.id}`}
                className="flex items-center gap-3 border-b border-border px-4 py-2.5 last:border-0 hover:bg-surface-2"
              >
                <span className="num w-[88px] flex-none text-xs text-text-faint">{c.code}</span>
                <div className="min-w-0 flex-1 truncate text-[13px] font-semibold">{c.title}</div>
                <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
              </Link>
            ))
          )}
        </div>
      )}

      <DashboardExplorer contracts={rows} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total marchés" value={String(stats.total_contracts)} delta={`${stats.clotures} clôturés`} />
        <KpiCard
          label="Échéance ≤ 30 j"
          value={String(stats.echeance_30j)}
          tone="warn"
          delta="dont critiques ≤ 7 j"
        />
        <KpiCard label="Marchés en retard" value={String(stats.en_retard)} tone="crit" delta="action requise" />
        <KpiCard label="Clôturés" value={String(stats.clotures)} tone="ok" delta="12 derniers mois" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Montant total engagé" value={formatAmount(stats.amount_total)} />
        <KpiCard label="Montant déjà payé" value={formatAmount(stats.amount_paid)} tone="ok" />
        <KpiCard label="Solde restant à payer" value={formatAmount(stats.balance)} tone="warn" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <KpiCard
          label="Délai moyen lancement → soumission"
          value={avgLaunchToSubmission !== null ? `${avgLaunchToSubmission} j` : "—"}
          delta="entre l'appel d'offres et le dépôt des offres"
        />
        <KpiCard
          label="Délai moyen soumission → signature"
          value={avgSubmissionToSignature !== null ? `${avgSubmissionToSignature} j` : "—"}
          delta="entre le dépôt des offres et la signature"
        />
      </div>

      <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-[1.3fr_1fr]">
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="text-[14.5px] font-semibold">Marchés en retard — les plus critiques</h3>
            <Link href="/contracts?filter=en_retard" className="text-xs font-semibold text-brand-600">
              Voir tout →
            </Link>
          </div>
          {late.length === 0 ? (
            <p className="px-4 py-6 text-sm text-text-faint">Aucun marché en retard. 🎉</p>
          ) : (
            late.map((c) => (
              <Link
                key={c.id}
                href={`/contracts/${c.id}`}
                className="flex items-center gap-3 border-b border-border px-4 py-2.5 last:border-0 hover:bg-surface-2"
              >
                <span className="num w-[88px] flex-none text-xs text-text-faint">{c.code}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold">{c.title}</div>
                  <div className="text-[11.5px] text-text-muted">
                    Resp. {c.responsibles?.full_name} · {c.departments?.name}
                  </div>
                </div>
                <div className="num flex-none text-right text-[13px] font-bold text-crit-600">
                  {c.days_late} j<span className="block text-[10px] font-body font-medium text-text-faint">de retard</span>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="rounded-md border border-border bg-surface p-4 shadow-card">
          <h3 className="mb-3 text-[14.5px] font-semibold">Répartition par statut</h3>
          {STATUS_ORDER.map(({ key, label, color }) => {
            const count = rows.filter((c) => c.status === key).length;
            return (
              <div key={key} className="mb-2.5 grid grid-cols-[100px_1fr_28px] items-center gap-2.5 text-xs">
                <span className="text-text-muted">{label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${(count / total) * 100}%` }} />
                </div>
                <span className="num text-right text-text-muted">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
        <div className="rounded-md border border-border bg-surface p-4 shadow-card">
          <h3 className="mb-3 text-[14.5px] font-semibold">Répartition par type de marché</h3>
          {typeDistribution.length === 0 ? (
            <p className="text-sm text-text-faint">Aucun marché catégorisé pour le moment.</p>
          ) : (
            typeDistribution.map(([label, count]) => (
              <div key={label} className="mb-2.5 grid grid-cols-[1fr_auto] items-center gap-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-28 flex-none truncate text-text-muted">{label}</span>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-violet-500" style={{ width: `${(count / total) * 100}%` }} />
                  </div>
                </div>
                <span className="num text-text-muted">{count}</span>
              </div>
            ))
          )}
        </div>

        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border px-4 py-3">
            <h3 className="text-[14.5px] font-semibold">Fournisseurs les plus sollicités</h3>
          </div>
          {topProviders.length === 0 ? (
            <p className="px-4 py-6 text-sm text-text-faint">Aucun soumissionnaire enregistré pour le moment.</p>
          ) : (
            topProviders.map(([name, { total: t, won }]) => (
              <div key={name} className="flex items-center justify-between border-b border-border px-4 py-2.5 last:border-0">
                <span className="truncate text-[13px] font-semibold">{name}</span>
                <span className="num flex-none text-xs text-text-muted">
                  {t} offre{t > 1 ? "s" : ""} · <span className="text-violet-600">{won} gagnée{won > 1 ? "s" : ""}</span>
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h3 className="text-[14.5px] font-semibold">Marchés arrivant à échéance (30 prochains jours)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Marché</th>
                <th className="px-4 py-2.5">Responsable</th>
                <th className="px-4 py-2.5">Échéance</th>
                <th className="px-4 py-2.5">Statut</th>
                <th className="px-4 py-2.5">Solde</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((c) => (
                <tr key={c.id} className="border-t border-border hover:bg-surface-2">
                  <td className="px-4 py-2.5 font-mono text-xs text-text-muted">{c.code}</td>
                  <td className="px-4 py-2.5">
                    <Link href={`/contracts/${c.id}`} className="font-semibold hover:text-brand-600">
                      {c.title}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{c.responsibles?.full_name}</td>
                  <td className="num px-4 py-2.5">{formatDate(c.due_date)}</td>
                  <td className="px-4 py-2.5">
                    <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
                  </td>
                  <td className="num px-4 py-2.5">{formatAmount(c.balance, c.currency)}</td>
                </tr>
              ))}
              {upcoming.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-text-faint">
                    Aucune échéance dans les 30 prochains jours.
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
