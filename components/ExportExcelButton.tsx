"use client";

import * as XLSX from "xlsx";
import { STATUS_LABELS } from "@/lib/delays";
import { formatDate } from "@/lib/format";
import type { ContractWithDelay } from "@/types/database";

type ReportRow = ContractWithDelay & {
  departments?: { name: string } | null;
  responsibles?: { full_name: string; phone: string | null; email: string | null } | null;
  contract_types?: { name: string } | null;
};

export function ExportExcelButton({ contracts, filename }: { contracts: ReportRow[]; filename: string }) {
  function handleExport() {
    const rows = contracts.map((c) => ({
      Code: c.code,
      Marché: c.title,
      Service: c.departments?.name ?? "",
      Catégorie: c.contract_types?.name ?? "",
      Responsable: c.responsibles?.full_name ?? "",
      "Contact responsable": c.responsibles?.email || c.responsibles?.phone || "",
      Statut: STATUS_LABELS[c.status],
      Échéance: formatDate(c.due_date),
      "Jours restants": c.days_remaining,
      "Jours de retard": c.days_late,
      Devise: c.currency,
      "Montant total": c.amount_total,
      "Montant payé": c.amount_paid,
      "Solde restant": c.balance,
    }));

    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet["!cols"] = [
      { wch: 14 }, { wch: 38 }, { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 24 },
      { wch: 14 }, { wch: 13 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Marchés");
    XLSX.writeFile(workbook, filename);
  }

  return (
    <button
      onClick={handleExport}
      className="no-print flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-surface-2"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
        <path d="M5 5.5 11 10.5M11 5.5 5 10.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      Exporter (Excel)
    </button>
  );
}
