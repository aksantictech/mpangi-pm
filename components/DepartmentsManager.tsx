"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateDepartment, toggleDepartmentActive, deleteDepartment } from "@/app/actions/org";
import type { Department } from "@/types/database";

function DepartmentRow({ dept }: { dept: Department }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(dept.name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("name", name);
    const result = await updateDepartment(dept.id, fd);
    setLoading(false);
    if (result.error) return setError(result.error);
    setEditing(false);
    router.refresh();
  }

  async function handleToggle() {
    setLoading(true);
    await toggleDepartmentActive(dept.id, !dept.active);
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm(`Supprimer définitivement le service "${dept.name}" ?`)) return;
    setLoading(true);
    const result = await deleteDepartment(dept.id);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.refresh();
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1.5 rounded-full border border-brand-600 bg-surface px-2 py-1">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          className="w-32 bg-transparent text-xs outline-none"
        />
        <button onClick={save} disabled={loading} className="text-xs font-semibold text-ok-600">
          ✓
        </button>
        <button onClick={() => setEditing(false)} className="text-xs text-text-faint">
          ✕
        </button>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-1 rounded-full bg-surface-2 px-1 py-1 pl-3 text-xs font-medium">
      <span className={dept.active ? "" : "text-text-faint line-through"}>{dept.name}</span>
      <button onClick={() => setEditing(true)} title="Modifier" className="rounded-full px-1.5 py-0.5 text-text-faint hover:bg-surface hover:text-brand-600">
        ✎
      </button>
      <button onClick={handleToggle} disabled={loading} title={dept.active ? "Désactiver" : "Activer"} className="rounded-full px-1.5 py-0.5 text-text-faint hover:bg-surface hover:text-warn-600">
        {dept.active ? "⏻" : "⏼"}
      </button>
      <button onClick={handleDelete} disabled={loading} title="Supprimer" className="rounded-full px-1.5 py-0.5 text-text-faint hover:bg-surface hover:text-crit-600">
        🗑
      </button>
      {error && <span className="text-crit-600">{error}</span>}
    </div>
  );
}

export function DepartmentsManager({ departments }: { departments: Department[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {departments.map((d) => (
        <DepartmentRow key={d.id} dept={d} />
      ))}
    </div>
  );
}
