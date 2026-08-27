"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["departments", "responsibles", "contracts", "contract_milestones", "bidders", "payments", "audit_logs"] as const;

export function BackupExportButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const snapshot: Record<string, unknown> = { exported_at: new Date().toISOString() };

    for (const table of TABLES) {
      const { data, error } = await supabase.from(table).select("*");
      if (error) {
        setLoading(false);
        return setError(`Échec sur "${table}" : ${error.message}`);
      }
      snapshot[table] = data;
    }

    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mpangi-pm-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setLoading(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleExport}
        disabled={loading}
        className="self-start rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-surface-2 disabled:opacity-60"
      >
        {loading ? "Export en cours…" : "⭳ Exporter un instantané (JSON)"}
      </button>
      {error && <p className="text-xs text-crit-600">{error}</p>}
    </div>
  );
}
