"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createContractType, toggleContractTypeActive, deleteContractType } from "@/app/actions/org";
import type { ContractType } from "@/types/database";

function TypeChip({ t }: { t: ContractType }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    setLoading(true);
    await toggleContractTypeActive(t.id, !t.active);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm(`Supprimer définitivement le type "${t.name}" ?`)) return;
    setLoading(true);
    const result = await deleteContractType(t.id);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-xs font-medium">
      <span className={t.active ? "" : "text-text-faint line-through"}>{t.name}</span>
      <button onClick={handleToggle} disabled={loading} title={t.active ? "Désactiver" : "Activer"} className="text-text-faint hover:text-warn-600">
        {t.active ? "⏻" : "⏼"}
      </button>
      <button onClick={handleDelete} disabled={loading} title="Supprimer" className="text-text-faint hover:text-crit-600">
        🗑
      </button>
      {error && <span className="text-crit-600">{error}</span>}
    </div>
  );
}

export function ContractTypesManager({ types }: { types: ContractType[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await createContractType(new FormData(e.currentTarget));
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <div className="rounded-md border border-border bg-surface p-4 shadow-card">
      <h3 className="mb-2 text-[13px] font-semibold">Types de marché</h3>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {types.map((t) => (
          <TypeChip key={t.id} t={t} />
        ))}
        {types.length === 0 && <p className="text-xs text-text-faint">Aucun type défini.</p>}
      </div>
      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input
          name="name"
          required
          placeholder="Nom du type (ex. Travaux publics)"
          className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-solid px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
        >
          {loading ? "Ajout…" : "+ Ajouter"}
        </button>
        {error && <p className="text-xs text-crit-600">{error}</p>}
      </form>
    </div>
  );
}
