"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendReminder } from "@/app/actions/contracts";

export function ReminderButton({ contractId }: { contractId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const result = await sendReminder(contractId);
      if (result?.error) return setError(result.error);
      setSent(true);
      router.refresh();
    } catch {
      setError("Une erreur inattendue est survenue. Rechargez la page et réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="no-print flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={loading || sent}
        className="flex items-center gap-1.5 rounded-lg bg-crit-600 px-3.5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path
            d="M8 1.6c-1.9 0-3.2 1.5-3.2 3.4v2.2c0 .6-.2 1.2-.6 1.7l-1 1.2c-.5.6-.1 1.6.6 1.6h8.4c.7 0 1.1-1 .6-1.6l-1-1.2c-.4-.5-.6-1.1-.6-1.7V5c0-1.9-1.3-3.4-3.2-3.4Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M6.4 12.6a1.7 1.7 0 0 0 3.2 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        {loading ? "Envoi…" : sent ? "Rappel envoyé" : "Envoyer un rappel"}
      </button>
      {error && <span className="text-xs text-crit-600">{error}</span>}
    </div>
  );
}
