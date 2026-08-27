"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { StatusChip } from "@/components/StatusChip";
import { DelayChip } from "@/components/DelayChip";
import { formatAmount } from "@/lib/format";
import type { ContractStatus, ContractWithDelay } from "@/types/database";

type Quick = "tous" | "en_retard" | "a_surveiller" | "en_cours" | "cloture";

const QUICK_FILTERS: { key: Quick; label: string }[] = [
  { key: "tous", label: "Tous" },
  { key: "en_retard", label: "En retard" },
  { key: "a_surveiller", label: "À surveiller" },
  { key: "en_cours", label: "En cours" },
  { key: "cloture", label: "Clôturés" },
];

const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export function DashboardExplorer({ contracts }: { contracts: ContractWithDelay[] }) {
  const [quick, setQuick] = useState<Quick>("tous");
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");

  const years = useMemo(() => {
    const set = new Set(contracts.map((c) => new Date(c.due_date).getFullYear()));
    return Array.from(set).sort((a, b) => b - a);
  }, [contracts]);

  const counts = useMemo(() => {
    const c: Record<Quick, number> = { tous: contracts.length, en_retard: 0, a_surveiller: 0, en_cours: 0, cloture: 0 };
    for (const row of contracts) {
      if (row.delay_bucket === "en_retard") c.en_retard++;
      if (row.status === "a_surveiller") c.a_surveiller++;
      if (row.status === "en_cours") c.en_cours++;
      if (row.status === "cloture") c.cloture++;
    }
    return c;
  }, [contracts]);

  const filtered = useMemo(() => {
    let rows = contracts;
    if (quick === "en_retard") rows = rows.filter((r) => r.delay_bucket === "en_retard");
    else if (quick !== "tous") rows = rows.filter((r) => r.status === (quick as ContractStatus));

    if (year) rows = rows.filter((r) => new Date(r.due_date).getFullYear() === Number(year));
    if (month) rows = rows.filter((r) => new Date(r.due_date).getMonth() === Number(month));

    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter(
        (r) =>
          r.code.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.responsibles?.full_name?.toLowerCase().includes(q)
      );
    }
    return rows;
  }, [contracts, quick, query, year, month]);

  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3.5">
        <div className="flex min-w-[200px] flex-1 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs">
          <span className="text-text-faint">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un marché, un responsable…"
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs">
          <option value="">Toutes les années</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs">
          <option value="">Tous les mois</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i}>
              {m}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setQuick(f.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                quick === f.key ? "bg-brand-solid text-white" : "bg-surface-2 text-text-muted hover:bg-border"
              }`}
            >
              {f.label} <span className="num opacity-80">· {counts[f.key]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Marché</th>
              <th className="px-4 py-2.5">Responsable</th>
              <th className="px-4 py-2.5">Statut</th>
              <th className="px-4 py-2.5">Échéance</th>
              <th className="px-4 py-2.5">Solde</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 8).map((c) => (
              <tr key={c.id} className="border-t border-border hover:bg-surface-2">
                <td className="px-4 py-2.5 font-mono text-xs text-text-muted">{c.code}</td>
                <td className="px-4 py-2.5">
                  <Link href={`/contracts/${c.id}`} className="font-semibold hover:text-brand-600">
                    {c.title}
                  </Link>
                </td>
                <td className="px-4 py-2.5">{c.responsibles?.full_name ?? "—"}</td>
                <td className="px-4 py-2.5">
                  <StatusChip status={c.status} />
                </td>
                <td className="px-4 py-2.5">
                  <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
                </td>
                <td className="num px-4 py-2.5">{formatAmount(c.balance, c.currency)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-faint">
                  Aucun marché ne correspond à cette recherche.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > 8 && (
        <div className="border-t border-border px-4 py-2.5 text-center text-xs text-text-faint">
          {filtered.length - 8} marché(s) supplémentaire(s) —{" "}
          <Link href="/contracts" className="font-semibold text-brand-600">
            voir la liste complète →
          </Link>
        </div>
      )}
    </div>
  );
}
