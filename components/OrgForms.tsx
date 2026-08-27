"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createResponsible, createDepartment } from "@/app/actions/org";
import type { Department } from "@/types/database";

export function AddResponsibleForm({ departments }: { departments: Department[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const input = "rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await createResponsible(new FormData(e.currentTarget));
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <input name="full_name" required placeholder="Nom complet *" className={input} />
      <input name="function_title" placeholder="Fonction" className={input} />
      <select name="department_id" className={input}>
        <option value="">Service — optionnel</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <input name="phone" placeholder="Téléphone" className={input} />
      <input name="email" type="email" placeholder="E-mail" className={input} />
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-brand-solid px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
      >
        {loading ? "Ajout…" : "+ Ajouter un responsable"}
      </button>
      {error && <p className="col-span-full text-xs text-crit-600">{error}</p>}
    </form>
  );
}

export function AddDepartmentForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await createDepartment(new FormData(e.currentTarget));
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <input
        name="name"
        required
        placeholder="Nom du service / direction"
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
  );
}
