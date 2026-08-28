"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addBidder } from "@/app/actions/contracts";
import type { Provider } from "@/types/database";

export function BidderForm({ contractId, providers = [] }: { contractId: string; providers?: Provider[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [providerId, setProviderId] = useState("");
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  function reset() {
    setProviderId("");
    setCompany("");
    setContact("");
    setPhone("");
    setEmail("");
  }

  function selectProvider(id: string) {
    const p = providers.find((pr) => pr.id === id);
    setProviderId(id);
    setCompany(p?.name ?? "");
    setContact(p?.responsible_name ?? "");
    setPhone(p?.phone ?? "");
    setEmail(p?.email ?? "");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const result = await addBidder(contractId, formData);
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    reset();
    setOpen(false);
    router.refresh();
  }

  const input = "rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600";

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-lg border border-dashed border-border-strong py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50"
      >
        + Ajouter un soumissionnaire
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="col-span-full flex flex-col gap-2 rounded-lg border border-border p-3">
      <input type="hidden" name="provider_id" value={providerId} />
      {providers.length > 0 && (
        <select value={providerId} onChange={(e) => selectProvider(e.target.value)} className={input}>
          <option value="">Fournisseur enregistré…</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.rating ? ` — ${"★".repeat(p.rating)}${"☆".repeat(5 - p.rating)}` : ""}
            </option>
          ))}
        </select>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          name="company_name"
          required
          value={company}
          onChange={(e) => {
            setCompany(e.target.value);
            setProviderId("");
          }}
          placeholder="Société *"
          className={input}
        />
        <input name="contact_name" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nom du contact" className={input} />
        <input name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Téléphone" className={input} />
        <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" className={input} />
        <input name="offer_amount" type="number" min={0} step="0.01" placeholder="Montant de l'offre" className={input} />
      </div>
      {error && <p className="text-xs text-crit-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            reset();
          }}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-text-muted"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
        >
          {loading ? "Ajout…" : "Ajouter"}
        </button>
      </div>
    </form>
  );
}
