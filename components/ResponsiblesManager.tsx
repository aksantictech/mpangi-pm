"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateResponsible, toggleResponsibleActive, deleteResponsible } from "@/app/actions/org";
import type { Department, Responsible } from "@/types/database";

function ResponsibleRow({ r, departments }: { r: Responsible & { departments: { name: string } | null }; departments: Department[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: r.full_name,
    function_title: r.function_title ?? "",
    department_id: r.department_id ?? "",
    phone: r.phone ?? "",
    email: r.email ?? "",
  });

  const input = "rounded-lg border border-border-strong bg-surface px-2 py-1 text-xs outline-none focus:border-brand-600";

  async function save() {
    setLoading(true);
    setError(null);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.set(k, v));
    const result = await updateResponsible(r.id, fd);
    setLoading(false);
    if (result.error) return setError(result.error);
    setEditing(false);
    router.refresh();
  }

  async function handleToggle() {
    setLoading(true);
    await toggleResponsibleActive(r.id, !r.active);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm(`Supprimer définitivement "${r.full_name}" ?`)) return;
    setLoading(true);
    const result = await deleteResponsible(r.id);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  if (editing) {
    return (
      <tr className="border-t border-border bg-brand-50">
        <td className="px-4 py-2.5">
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={input} />
        </td>
        <td className="px-4 py-2.5">
          <input value={form.function_title} onChange={(e) => setForm({ ...form, function_title: e.target.value })} className={input} />
        </td>
        <td className="px-4 py-2.5">
          <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className={input}>
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </td>
        <td className="px-4 py-2.5">
          <div className="flex flex-col gap-1">
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Téléphone" className={input} />
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-mail" className={input} />
          </div>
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
    <tr className={`border-t border-border ${r.active ? "" : "opacity-50"}`}>
      <td className="px-4 py-2.5 font-semibold">{r.full_name}</td>
      <td className="px-4 py-2.5 text-text-muted">{r.function_title ?? "—"}</td>
      <td className="px-4 py-2.5">{r.departments?.name ?? "—"}</td>
      <td className="px-4 py-2.5 text-text-muted">{[r.phone, r.email].filter(Boolean).join(" · ") || "—"}</td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3 text-xs font-semibold">
          <button onClick={() => setEditing(true)} className="text-brand-600">
            Modifier
          </button>
          <button onClick={handleToggle} disabled={loading} className="text-warn-600">
            {r.active ? "Désactiver" : "Activer"}
          </button>
          <button onClick={handleDelete} disabled={loading} className="text-crit-600">
            Supprimer
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ResponsiblesManager({
  responsibles,
  departments,
}: {
  responsibles: (Responsible & { departments: { name: string } | null })[];
  departments: Department[];
}) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="bg-surface-2 text-left text-[10.5px] uppercase tracking-wide text-text-faint">
          <th className="px-4 py-2.5">Nom</th>
          <th className="px-4 py-2.5">Fonction</th>
          <th className="px-4 py-2.5">Service</th>
          <th className="px-4 py-2.5">Contact</th>
          <th className="px-4 py-2.5">Actions</th>
        </tr>
      </thead>
      <tbody>
        {responsibles.map((r) => (
          <ResponsibleRow key={r.id} r={r} departments={departments} />
        ))}
        {responsibles.length === 0 && (
          <tr>
            <td colSpan={5} className="px-4 py-8 text-center text-text-faint">
              Aucun responsable enregistré pour le moment.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
