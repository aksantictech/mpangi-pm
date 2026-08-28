"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createUserAccount } from "@/app/actions/org";
import type { Department } from "@/types/database";

const ROLE_OPTIONS = [
  { value: "consultation", label: "Consultation" },
  { value: "gestionnaire", label: "Responsable / Gestionnaire" },
  { value: "direction", label: "Direction / Superviseur" },
  { value: "admin", label: "Administrateur" },
];

export function CreateUserForm({
  serviceRoleConfigured,
  departments,
}: {
  serviceRoleConfigured: boolean;
  departments: Department[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCreated(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email"));
    const result = await createUserAccount(formData);
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    if (result.password) setCreated({ email, password: result.password });
    router.refresh();
  }

  const input = "rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600";

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-2.5">
      {!serviceRoleConfigured && (
        <p className="rounded-lg bg-warn-100 px-3 py-2 text-xs text-warn-600">
          Création directe désactivée : `SUPABASE_SERVICE_ROLE_KEY` n'est pas configurée (voir README). La personne
          peut en attendant créer son propre accès depuis `/login`, puis attribuez-lui un rôle ci-dessous.
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <input name="first_name" placeholder="Prénom" className={input} />
        <input name="last_name" placeholder="Nom" className={input} />
        <input name="email" type="email" required placeholder="E-mail *" className={input} />
        <input name="phone" placeholder="Téléphone" className={input} />
        <select name="department_id" className={input}>
          <option value="">Service — optionnel</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select name="role" defaultValue="consultation" className={input}>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <input name="password" type="text" placeholder="Mot de passe (vide = généré auto.)" className={`${input} sm:col-span-2 lg:col-span-1`} />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="self-start rounded-lg bg-brand-solid px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
      >
        {loading ? "Création…" : "+ Créer le compte"}
      </button>
      {error && <p className="text-xs text-crit-600">{error}</p>}
      {created && (
        <div className="rounded-lg bg-ok-100 px-3 py-2.5 text-xs text-ok-600">
          Compte créé pour <strong>{created.email}</strong>. Mot de passe à communiquer :{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[13px] text-text">{created.password}</code>
          <br />
          <span className="text-text-muted">
            Il n'est affiché qu'une seule fois — notez-le maintenant. La personne pourra le changer depuis Mon profil
            → Mot de passe.
          </span>
        </div>
      )}
    </form>
  );
}
