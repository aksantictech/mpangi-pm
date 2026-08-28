"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createProvider, updateProvider, toggleProviderActive, deleteProvider } from "@/app/actions/org";
import { StarRating } from "@/components/StarRating";
import type { Provider } from "@/types/database";

async function uploadLogo(providerId: string, file: File): Promise<string | null> {
  const supabase = createClient();
  const ext = file.name.split(".").pop();
  const path = `${providerId}/logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("providers").upload(path, file, { upsert: true });
  if (error) return null;
  return supabase.storage.from("providers").getPublicUrl(path).data.publicUrl;
}

function Avatar({ url, name }: { url: string | null; name: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="h-9 w-9 flex-none rounded-lg object-cover" />;
  }
  return (
    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-100 text-xs font-semibold text-brand-700">
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

function AddProviderForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const input = "rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-brand-600";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const file = fileRef.current?.files?.[0];
    const result = await createProvider(formData);
    if (result.error) {
      setLoading(false);
      return setError(result.error);
    }
    if (result.id && file) {
      const url = await uploadLogo(result.id, file);
      if (url) {
        const logoForm = new FormData();
        logoForm.set("name", String(formData.get("name")));
        logoForm.set("responsible_name", String(formData.get("responsible_name") ?? ""));
        logoForm.set("email", String(formData.get("email") ?? ""));
        logoForm.set("phone", String(formData.get("phone") ?? ""));
        logoForm.set("address", String(formData.get("address") ?? ""));
        logoForm.set("notes", String(formData.get("notes") ?? ""));
        logoForm.set("rating", String(formData.get("rating") ?? ""));
        logoForm.set("logo_url", url);
        await updateProvider(result.id, logoForm);
      }
    }
    setLoading(false);
    formRef.current?.reset();
    setRating(null);
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <input name="name" required placeholder="Nom du fournisseur *" className={input} />
      <input name="responsible_name" placeholder="Nom du responsable" className={input} />
      <input name="email" type="email" placeholder="E-mail" className={input} />
      <input name="phone" placeholder="Téléphone" className={input} />
      <input name="address" placeholder="Adresse" className={input} />
      <input type="hidden" name="rating" value={rating ?? ""} />
      <div className="flex items-center gap-2 text-xs text-text-muted">
        Note
        <StarRating value={rating} onChange={setRating} />
      </div>
      <label className="flex items-center gap-2 text-xs text-text-muted">
        Logo
        <input ref={fileRef} type="file" accept="image/*" className="text-xs" />
      </label>
      <textarea name="notes" placeholder="Notes (domaine d'activité, spécialités…)" rows={2} className={`${input} sm:col-span-2 lg:col-span-3`} />
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-brand-solid px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60 sm:col-span-2 lg:col-span-1"
      >
        {loading ? "Ajout…" : "+ Ajouter un fournisseur"}
      </button>
      {error && <p className="col-span-full text-xs text-crit-600">{error}</p>}
    </form>
  );
}

function ProviderRow({ p }: { p: Provider }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: p.name,
    responsible_name: p.responsible_name ?? "",
    email: p.email ?? "",
    phone: p.phone ?? "",
    address: p.address ?? "",
  });
  const [rating, setRating] = useState<number | null>(p.rating ?? null);
  const fileRef = useRef<HTMLInputElement>(null);

  const input = "rounded-lg border border-border-strong bg-surface px-2 py-1 text-xs outline-none focus:border-brand-600";

  async function save() {
    setLoading(true);
    setError(null);
    const file = fileRef.current?.files?.[0];
    let logoUrl = "";
    if (file) logoUrl = (await uploadLogo(p.id, file)) ?? "";
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.set(k, v));
    fd.set("rating", rating != null ? String(rating) : "");
    if (logoUrl) fd.set("logo_url", logoUrl);
    const result = await updateProvider(p.id, fd);
    setLoading(false);
    if (result.error) return setError(result.error);
    setEditing(false);
    router.refresh();
  }

  async function handleToggle() {
    setLoading(true);
    await toggleProviderActive(p.id, !p.active);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm(`Supprimer définitivement "${p.name}" ?`)) return;
    setLoading(true);
    const result = await deleteProvider(p.id);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  if (editing) {
    return (
      <tr className="border-t border-border bg-brand-50">
        <td className="px-4 py-2.5">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
          <input ref={fileRef} type="file" accept="image/*" className="mt-1 w-full text-[10px]" />
        </td>
        <td className="px-4 py-2.5">
          <input value={form.responsible_name} onChange={(e) => setForm({ ...form, responsible_name: e.target.value })} className={input} />
        </td>
        <td className="px-4 py-2.5">
          <div className="flex flex-col gap-1">
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Téléphone" className={input} />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-mail" className={input} />
          </div>
        </td>
        <td className="px-4 py-2.5">
          <StarRating value={rating} onChange={setRating} />
        </td>
        <td className="px-4 py-2.5">
          <div className="flex gap-2">
            <button onClick={save} disabled={loading} className="text-xs font-semibold text-ok-600">
              Enregistrer
            </button>
            <button onClick={() => setEditing(false)} className="text-xs text-text-faint">
              Annuler
            </button>
          </div>
          {error && <div className="text-xs text-crit-600">{error}</div>}
        </td>
      </tr>
    );
  }

  return (
    <tr className={`border-t border-border ${p.active ? "" : "opacity-50"}`}>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Avatar url={p.logo_url} name={p.name} />
          <span className="font-semibold">{p.name}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 text-text-muted">{p.responsible_name ?? "—"}</td>
      <td className="px-4 py-2.5 text-text-muted">{[p.phone, p.email].filter(Boolean).join(" · ") || "—"}</td>
      <td className="px-4 py-2.5">
        <StarRating value={p.rating ?? null} />
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3 text-xs font-semibold">
          <button onClick={() => setEditing(true)} className="text-brand-600">
            Modifier
          </button>
          <button onClick={handleToggle} disabled={loading} className="text-warn-600">
            {p.active ? "Désactiver" : "Activer"}
          </button>
          <button onClick={handleDelete} disabled={loading} className="text-crit-600">
            Supprimer
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ProvidersManager({ providers }: { providers: Provider[] }) {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
      <div className="border-b border-border p-4">
        <h3 className="mb-2.5 text-[13px] font-semibold">Ajouter un fournisseur</h3>
        <AddProviderForm />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
              <th className="px-4 py-2.5">Fournisseur</th>
              <th className="px-4 py-2.5">Responsable</th>
              <th className="px-4 py-2.5">Contact</th>
              <th className="px-4 py-2.5">Note</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {providers.map((p) => (
              <ProviderRow key={p.id} p={p} />
            ))}
            {providers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-text-faint">
                  Aucun fournisseur enregistré pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
