"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addPayment } from "@/app/actions/contracts";

export function PaymentForm({ contractId }: { contractId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await addPayment(contractId, formData);
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-lg border border-dashed border-border-strong py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50"
      >
        + Enregistrer un paiement
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-lg border border-border p-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          name="amount"
          type="number"
          min={0.01}
          step="0.01"
          required
          placeholder="Montant"
          className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600"
        />
        <input
          name="payment_date"
          type="date"
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600"
        />
      </div>
      <input
        name="note"
        placeholder="Note (ex. décompte n°2)"
        className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600"
      />
      {error && <p className="text-xs text-crit-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-text-muted">
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
        >
          {loading ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
