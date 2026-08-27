"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandMark } from "@/components/BrandMark";
import { HexBackground } from "@/components/HexBackground";

const ADMIN_CONTACT_EMAIL = "aksantictech@gmail.com";

export function LoginForm({ logoUrl }: { logoUrl: string | null }) {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return setError("Identifiants incorrects. Vérifiez votre e-mail et mot de passe.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-bg px-4 py-10">
      <HexBackground variant="vivid" />

      <div className="flex flex-1 flex-col items-center justify-center">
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
          <h1 className="mb-1 font-display text-[17px] font-semibold">Connexion</h1>
          <p className="mb-5 text-sm text-text-muted">Accédez au suivi des marchés et des délais.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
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
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 pr-10 text-sm outline-none focus:border-brand-600"
                  placeholder="8 caractères minimum"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint hover:text-text-muted"
                >
                  {showPassword ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M2 2l12 12M6.6 6.7a2 2 0 0 0 2.7 2.7M8 3.5c3.4 0 5.6 2.7 6.4 4.5-.3.7-.9 1.7-1.8 2.6M4.4 4.6C3 5.6 2 7 1.6 8c.8 1.8 3 4.5 6.4 4.5.8 0 1.5-.1 2.2-.4"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M1.6 8S3.8 3.5 8 3.5 14.4 8 14.4 8 12.2 12.5 8 12.5 1.6 8 1.6 8Z"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                      />
                      <circle cx="8" cy="8" r="2.1" stroke="currentColor" strokeWidth="1.3" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            {error && <p className="rounded-lg bg-crit-100 px-3 py-2 text-xs text-crit-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 rounded-lg bg-brand-solid py-2.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
            >
              {loading ? "Veuillez patienter…" : "Se connecter"}
            </button>
          </form>

          <button
            className="mt-4 w-full text-center text-xs font-medium text-brand-600"
            onClick={() => setShowForgot((v) => !v)}
          >
            Mot de passe oublié ?
          </button>

          {showForgot && (
            <div className="mt-3 rounded-lg bg-brand-50 px-3 py-2.5 text-xs text-text-muted">
              Contactez votre administrateur pour réinitialiser votre accès :{" "}
              <a href={`mailto:${ADMIN_CONTACT_EMAIL}`} className="font-semibold text-brand-600">
                {ADMIN_CONTACT_EMAIL}
              </a>
            </div>
          )}
        </div>
      </div>

      <footer className="relative pt-8 text-center text-[11.5px] text-text-faint">
        Propulsé par{" "}
        <a
          href="https://aksantictech.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand-600 hover:underline"
        >
          Aksantic Tech
        </a>{" "}
        © 2026
      </footer>
    </div>
  );
}
