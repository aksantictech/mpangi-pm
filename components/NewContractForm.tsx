"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createContract } from "@/app/actions/contracts";
import { STATUS_LABELS } from "@/lib/delays";
import type { Department, Responsible } from "@/types/database";

export function NewContractForm({
  departments,
  responsibles,
}: {
  departments: Department[];
  responsibles: Responsible[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await createContract(formData);
    setLoading(false);
    if (result.error) return setError(result.error);
    if (result.id) {
      router.push(`/contracts/${result.id}`);
      router.refresh();
    }
  }

  const field = "flex flex-col gap-1.5 text-sm";
  const input = "rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 shadow-card">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className={field}>
          Code du marché *
          <input name="code" required placeholder="MP-2026-031" className={input} />
        </label>
        <label className={field}>
          Statut initial
          <select name="status" defaultValue="brouillon" className={input}>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className={field}>
        Intitulé / objet du marché *
        <input name="title" required placeholder="Ex. Fourniture de matériel informatique" className={input} />
      </label>

      <label className={field}>
        Description courte
        <textarea name="description" rows={2} className={input} />
      </label>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className={field}>
          Type / catégorie
          <input name="category" placeholder="Travaux, fournitures, services…" className={input} />
        </label>
        <label className={field}>
          Service / direction
          <select name="department_id" className={input}>
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className={field}>
        Responsable principal *
        <select name="primary_responsible_id" required className={input}>
          <option value="">Sélectionner…</option>
          {responsibles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.full_name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <label className={field}>
          Date de lancement
          <input type="date" name="launch_date" className={input} />
        </label>
        <label className={field}>
          Date de signature
          <input type="date" name="signature_date" className={input} />
        </label>
        <label className={field}>
          Échéance contractuelle *
          <input type="date" name="due_date" required className={input} />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <label className={field}>
          Durée prévue (jours)
          <input type="number" name="duration_days" min={0} className={input} />
        </label>
        <label className={field}>
          Montant total
          <input type="number" name="amount_total" min={0} step="0.01" className={input} />
        </label>
        <label className={field}>
          Devise
          <select name="currency" defaultValue="USD" className={input}>
            <option value="USD">USD</option>
            <option value="CDF">CDF</option>
            <option value="AUTRE">Autre</option>
          </select>
        </label>
      </div>

      <label className={field}>
        Observations
        <textarea name="notes" rows={2} className={input} />
      </label>

      {error && <p className="rounded-lg bg-crit-100 px-3 py-2 text-xs text-crit-600">{error}</p>}

      <div className="flex justify-end gap-2.5">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
        >
          {loading ? "Enregistrement…" : "Créer le marché"}
        </button>
      </div>
    </form>
  );
}
