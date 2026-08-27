"use client";

import type { ContractWithDelay } from "@/types/database";
import { formatDate } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/delays";

function toCsvValue(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  return /[",\n;]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function ExportCsvButton({ contracts }: { contracts: ContractWithDelay[] }) {
  function handleExport() {
    const headers = [
      "Code",
      "Intitulé",
      "Service",
      "Responsable",
      "Statut",
      "Échéance",
      "Jours restants",
      "Jours de retard",
      "Montant total",
      "Montant payé",
      "Solde",
      "Devise",
    ];

    const lines = contracts.map((c) =>
      [
        c.code,
        c.title,
        c.departments?.name ?? "",
        c.responsibles?.full_name ?? "",
        STATUS_LABELS[c.status],
        c.due_date,
        c.days_remaining,
        c.days_late,
        c.amount_total,
        c.amount_paid,
        c.balance,
        c.currency,
      ]
        .map(toCsvValue)
        .join(";")
    );

    const csv = [headers.join(";"), ...lines].join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mpangi-pm-marches-${formatDate(new Date()).replace(/\s/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      onClick={handleExport}
      className="ml-auto flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-surface-2"
    >
      ⭳ Exporter (CSV)
    </button>
  );
}
