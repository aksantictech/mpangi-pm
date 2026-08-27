"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import type { Profile } from "@/types/database";

export function SettingsForm({ profile, email }: { profile: Profile; email: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"profile" | "password">(
    searchParams.get("tab") === "password" ? "password" : "profile"
  );

  const input = "rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600";

  // --- Profil ---
  const [firstName, setFirstName] = useState(profile.first_name ?? "");
  const [lastName, setLastName] = useState(profile.last_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const displayName = [firstName, lastName].filter(Boolean).join(" ").trim() || profile.full_name;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    setSavingProfile(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: firstName || null,
        last_name: lastName || null,
        full_name: displayName,
        phone: phone || null,
      })
      .eq("id", profile.id);
    setSavingProfile(false);
    if (error) return setProfileError(error.message);
    setProfileSaved(true);
    router.refresh();
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProfileError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop();
    const path = `${profile.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, cacheControl: "3600" });
    if (uploadError) {
      setUploading(false);
      return setProfileError(
        uploadError.message.includes("Bucket not found")
          ? "Le bucket de stockage \"avatars\" n'existe pas encore côté Supabase (voir supabase/migrations/0003)."
          : uploadError.message
      );
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: publicUrl })
      .eq("id", profile.id);
    setUploading(false);
    if (updateError) return setProfileError(updateError.message);
    setAvatarUrl(publicUrl);
    router.refresh();
  }

  // --- Mot de passe ---
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);
    if (newPassword.length < 8) return setPasswordError("8 caractères minimum.");
    if (newPassword !== confirmPassword) return setPasswordError("Les deux mots de passe ne correspondent pas.");

    setSavingPassword(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) return setPasswordError(error.message);
    setPasswordSaved(true);
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Mon compte</h1>
        <p className="text-sm text-text-muted">{email}</p>
      </div>

      <div className="flex gap-1.5 border-b border-border">
        <button
          onClick={() => setTab("profile")}
          className={`rounded-t-lg px-3.5 py-2 text-sm font-semibold ${
            tab === "profile" ? "border-b-2 border-brand-600 text-brand-600" : "text-text-muted"
          }`}
        >
          Profil &amp; photo
        </button>
        <button
          onClick={() => setTab("password")}
          className={`rounded-t-lg px-3.5 py-2 text-sm font-semibold ${
            tab === "password" ? "border-b-2 border-brand-600 text-brand-600" : "text-text-muted"
          }`}
        >
          Mot de passe
        </button>
      </div>

      {tab === "profile" && (
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 shadow-card">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 flex-none items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xl font-semibold text-brand-700">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initials(displayName || "?")
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-surface-2 disabled:opacity-60"
              >
                {uploading ? "Envoi…" : "Changer la photo"}
              </button>
              <input ref={fileInput} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              <p className="mt-1 text-[11px] text-text-faint">JPG ou PNG, 2 Mo max recommandé.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              Prénom
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={input} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              Nom
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={input} />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            Téléphone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+243 …" className={input} />
          </label>

          {profileError && <p className="rounded-lg bg-crit-100 px-3 py-2 text-xs text-crit-600">{profileError}</p>}
          {profileSaved && <p className="rounded-lg bg-ok-100 px-3 py-2 text-xs text-ok-600">Profil mis à jour.</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
            >
              {savingProfile ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      )}

      {tab === "password" && (
        <form onSubmit={handleChangePassword} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5 shadow-card">
          <label className="flex flex-col gap-1.5 text-sm">
            Nouveau mot de passe
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className={input}
              placeholder="8 caractères minimum"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Confirmer le mot de passe
            <input
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={input}
            />
          </label>

          {passwordError && <p className="rounded-lg bg-crit-100 px-3 py-2 text-xs text-crit-600">{passwordError}</p>}
          {passwordSaved && <p className="rounded-lg bg-ok-100 px-3 py-2 text-xs text-ok-600">Mot de passe modifié.</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
            >
              {savingPassword ? "Enregistrement…" : "Mettre à jour"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
