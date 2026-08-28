"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createContract } from "@/app/actions/contracts";
import { STATUS_LABELS } from "@/lib/delays";
import type { ContractType, Department, Provider, Responsible } from "@/types/database";

interface BidderRow {
  key: string;
  provider_id: string;
  company_name: string;
  contact_name: string;
  phone: string;
  email: string;
  offer_amount: string;
  is_winner: boolean;
}

function emptyBidder(): BidderRow {
  return {
    key: Math.random().toString(36).slice(2),
    provider_id: "",
    company_name: "",
    contact_name: "",
    phone: "",
    email: "",
    offer_amount: "",
    is_winner: false,
  };
}

export function NewContractForm({
  departments,
  responsibles,
  contractTypes,
  providers,
}: {
  departments: Department[];
  responsibles: Responsible[];
  contractTypes: ContractType[];
  providers: Provider[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [bidders, setBidders] = useState<BidderRow[]>([]);

  function addBidderRow() {
    setBidders((rows) => [...rows, emptyBidder()]);
  }

  function updateBidder(key: string, patch: Partial<BidderRow>) {
    setBidders((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeBidder(key: string) {
    setBidders((rows) => rows.filter((r) => r.key !== key));
  }

  function selectProvider(key: string, providerId: string) {
    const provider = providers.find((p) => p.id === providerId);
    updateBidder(key, {
      provider_id: providerId,
      company_name: provider?.name ?? "",
      contact_name: provider?.responsible_name ?? "",
      phone: provider?.phone ?? "",
      email: provider?.email ?? "",
    });
  }

  function setWinner(key: string) {
    setBidders((rows) => rows.map((r) => ({ ...r, is_winner: r.key === key })));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.set(
      "bidders_json",
      JSON.stringify(
        bidders
          .filter((b) => b.company_name.trim())
          .map((b) => ({
            provider_id: b.provider_id || undefined,
            company_name: b.company_name,
            contact_name: b.contact_name || undefined,
            phone: b.phone || undefined,
            email: b.email || undefined,
            offer_amount: b.offer_amount ? Number(b.offer_amount) : null,
            is_winner: b.is_winner,
          }))
      )
    );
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
          <select name="category_id" className={input}>
            <option value="">Sélectionner…</option>
            {contractTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-text-faint">Géré depuis Administration → Types de marché.</span>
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

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className={field}>
          Date de lancement de l'offre
          <input type="date" name="launch_date" className={input} />
        </label>
        <label className={field}>
          Date de soumission de l'offre
          <input type="date" name="submission_date" className={input} />
        </label>
        <label className={field}>
          Date de signature du contrat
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

      <div className="border-t border-border pt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-sm font-semibold">Soumissionnaires (facultatif)</span>
          <button type="button" onClick={addBidderRow} className="text-xs font-semibold text-brand-600">
            + Ajouter un soumissionnaire
          </button>
        </div>
        {bidders.length === 0 && (
          <p className="text-xs text-text-faint">
            Ajoutez les fournisseurs ayant postulé, puis désignez le gagnant. Sélectionnez une fiche existante pour
            préremplir les coordonnées, ou saisissez-les manuellement.
          </p>
        )}
        <div className="flex flex-col gap-2.5">
          {bidders.map((b) => (
            <div key={b.key} className="rounded-lg border border-border p-3">
              <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={b.provider_id}
                  onChange={(e) => selectProvider(b.key, e.target.value)}
                  className={input}
                >
                  <option value="">Fournisseur enregistré…</option>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  value={b.company_name}
                  onChange={(e) => updateBidder(b.key, { company_name: e.target.value, provider_id: "" })}
                  placeholder="Société *"
                  className={input}
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={b.contact_name}
                  onChange={(e) => updateBidder(b.key, { contact_name: e.target.value })}
                  placeholder="Nom du contact"
                  className={input}
                />
                <input
                  value={b.phone}
                  onChange={(e) => updateBidder(b.key, { phone: e.target.value })}
                  placeholder="Téléphone"
                  className={input}
                />
                <input
                  value={b.email}
                  onChange={(e) => updateBidder(b.key, { email: e.target.value })}
                  type="email"
                  placeholder="E-mail"
                  className={input}
                />
                <input
                  value={b.offer_amount}
                  onChange={(e) => updateBidder(b.key, { offer_amount: e.target.value })}
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Montant de l'offre"
                  className={input}
                />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-medium">
                  <input type="radio" name="winner_pick" checked={b.is_winner} onChange={() => setWinner(b.key)} />
                  Gagnant du marché
                </label>
                <button type="button" onClick={() => removeBidder(b.key)} className="text-xs text-crit-600">
                  Retirer
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
