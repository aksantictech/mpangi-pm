"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { inviteUser } from "@/app/actions/org";

const ROLE_OPTIONS = [
  { value: "consultation", label: "Consultation" },
  { value: "gestionnaire", label: "Responsable / Gestionnaire" },
  { value: "direction", label: "Direction / Superviseur" },
  { value: "admin", label: "Administrateur" },
];

export function InviteUserForm({ serviceRoleConfigured }: { serviceRoleConfigured: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const result = await inviteUser(new FormData(e.currentTarget));
    setLoading(false);
    if (result.error) return setError(result.error);
    formRef.current?.reset();
    setInfo("Invitation envoyée par e-mail.");
    router.refresh();
  }

  const input = "rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600";

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-2.5">
      {!serviceRoleConfigured && (
        <p className="rounded-lg bg-warn-100 px-3 py-2 text-xs text-warn-600">
          Invitation par e-mail désactivée : `SUPABASE_SERVICE_ROLE_KEY` n'est pas configurée (voir README). Les
          utilisateurs peuvent en attendant créer leur propre accès depuis la page de connexion.
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input name="full_name" placeholder="Nom complet" className={input} />
        <input name="email" type="email" required placeholder="E-mail *" className={input} />
        <select name="role" defaultValue="consultation" className={input}>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-solid px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
        >
          {loading ? "Envoi…" : "+ Inviter"}
        </button>
      </div>
      {error && <p className="text-xs text-crit-600">{error}</p>}
      {info && <p className="text-xs text-ok-600">{info}</p>}
    </form>
  );
}
