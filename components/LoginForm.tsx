"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandMark } from "@/components/BrandMark";
import { HexBackground } from "@/components/HexBackground";

export function LoginForm({ logoUrl }: { logoUrl: string | null }) {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError("Identifiants incorrects. Vérifiez votre e-mail et mot de passe.");
      router.push("/dashboard");
      router.refresh();
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      setLoading(false);
      if (error) return setError(error.message);
      setInfo("Compte créé. Un administrateur doit vous attribuer un rôle avant l'accès complet.");
      setMode("signin");
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <HexBackground variant="vivid" />

      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="Mpangi·PM — Passation de marché" className="relative mb-7 w-[190px] max-w-full" />
      ) : (
        <div className="relative mb-7 flex items-center gap-2.5">
          <BrandMark size={40} />
          <div>
            <div className="font-display text-xl font-semibold">Mpangi·PM</div>
            <div className="text-xs text-text-faint">Passation des marchés</div>
          </div>
        </div>
      )}

      <div className="relative w-full max-w-sm rounded-md border border-border bg-surface/90 p-7 shadow-card backdrop-blur-sm">
        <h1 className="mb-1 font-display text-[17px] font-semibold">
          {mode === "signin" ? "Connexion" : "Créer un compte"}
        </h1>
        <p className="mb-5 text-sm text-text-muted">
          {mode === "signin"
            ? "Accédez au suivi des marchés et des délais."
            : "Votre accès sera activé par un administrateur."}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "signup" && (
            <label className="flex flex-col gap-1.5 text-sm">
              Nom complet
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600"
                placeholder="Ex. Jonas Kabongo"
              />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm">
            E-mail professionnel
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600"
              placeholder="vous@structure.cd"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Mot de passe
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600"
              placeholder="8 caractères minimum"
            />
          </label>

          {error && <p className="rounded-lg bg-crit-100 px-3 py-2 text-xs text-crit-600">{error}</p>}
          {info && <p className="rounded-lg bg-ok-100 px-3 py-2 text-xs text-ok-600">{info}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 rounded-lg bg-brand-solid py-2.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
          >
            {loading ? "Veuillez patienter…" : mode === "signin" ? "Se connecter" : "Créer le compte"}
          </button>
        </form>

        <button
          className="mt-4 w-full text-center text-xs font-medium text-brand-600"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setInfo(null);
          }}
        >
          {mode === "signin" ? "Pas encore de compte ? Créer un accès" : "Déjà inscrit ? Se connecter"}
        </button>
      </div>
    </div>
  );
}
