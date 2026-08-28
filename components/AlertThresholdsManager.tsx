"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upsertAlertThreshold, deleteAlertThreshold } from "@/app/actions/org";
import type { Department } from "@/types/database";

interface ThresholdRow {
  department_id: string | null;
  pre_alert_days: number;
  alert_days: number;
  critical_days: number;
}

function ThresholdForm({
  label,
  hint,
  departmentId,
  initial,
  onSaved,
  onRemove,
}: {
  label: string;
  hint?: string;
  departmentId: string | null;
  initial: ThresholdRow;
  onSaved: () => void;
  onRemove?: () => void;
}) {
  const [pre, setPre] = useState(String(initial.pre_alert_days));
  const [alert, setAlert] = useState(String(initial.alert_days));
  const [crit, setCrit] = useState(String(initial.critical_days));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const input = "w-16 rounded-lg border border-border-strong bg-surface px-2 py-1 text-center text-sm outline-none focus:border-brand-600";

  async function handleSave() {
    setLoading(true);
    setError(null);
    setSaved(false);
    const fd = new FormData();
    fd.set("pre_alert_days", pre);
    fd.set("alert_days", alert);
    fd.set("critical_days", crit);
    const result = await upsertAlertThreshold(departmentId, fd);
    setLoading(false);
    if (result.error) return setError(result.error);
    setSaved(true);
    onSaved();
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
      <div className="min-w-[140px] flex-1">
        <div className="text-sm font-semibold">{label}</div>
        {hint && <div className="text-[11px] text-text-faint">{hint}</div>}
      </div>
      <label className="flex items-center gap-1.5 text-xs text-text-muted">
        Pré-alerte (J-)
        <input type="number" min={1} value={pre} onChange={(e) => setPre(e.target.value)} className={input} />
      </label>
      <label className="flex items-center gap-1.5 text-xs text-text-muted">
        Alerte (J-)
        <input type="number" min={1} value={alert} onChange={(e) => setAlert(e.target.value)} className={input} />
      </label>
      <label className="flex items-center gap-1.5 text-xs text-text-muted">
        Critique (J-)
        <input type="number" min={1} value={crit} onChange={(e) => setCrit(e.target.value)} className={input} />
      </label>
      <button
        onClick={handleSave}
        disabled={loading}
        className="rounded-lg bg-brand-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
      >
        {loading ? "…" : "Enregistrer"}
      </button>
      {onRemove && (
        <button onClick={onRemove} className="text-xs text-crit-600">
          Revenir au seuil global
        </button>
      )}
      {saved && <span className="text-xs text-ok-600">✓</span>}
      {error && <span className="text-xs text-crit-600">{error}</span>}
    </div>
  );
}

export function AlertThresholdsManager({
  departments,
  thresholds,
}: {
  departments: Department[];
  thresholds: ThresholdRow[];
}) {
  const router = useRouter();
  const [overriding, setOverriding] = useState<Set<string>>(
    new Set(thresholds.filter((t) => t.department_id).map((t) => t.department_id as string))
  );

  const global = thresholds.find((t) => t.department_id === null) ?? {
    department_id: null,
    pre_alert_days: 30,
    alert_days: 15,
    critical_days: 7,
  };

  function byDept(id: string): ThresholdRow {
    return thresholds.find((t) => t.department_id === id) ?? { ...global, department_id: id };
  }

  async function handleRemoveOverride(departmentId: string) {
    await deleteAlertThreshold(departmentId);
    setOverriding((prev) => {
      const next = new Set(prev);
      next.delete(departmentId);
      return next;
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-text-muted">
        Nombre de jours avant l'échéance déclenchant chaque niveau d'alerte (J-30 / J-15 / J-7 par défaut). S'applique
        automatiquement au calcul des retards et aux notifications.
      </p>
      <ThresholdForm label="Seuil global" hint="s'applique à tous les services sans réglage particulier" departmentId={null} initial={global} onSaved={() => router.refresh()} />

      {departments.map((d) => {
        const hasOverride = overriding.has(d.id);
        return hasOverride ? (
          <ThresholdForm
            key={d.id}
            label={d.name}
            departmentId={d.id}
            initial={byDept(d.id)}
            onSaved={() => router.refresh()}
            onRemove={() => handleRemoveOverride(d.id)}
          />
        ) : (
          <div key={d.id} className="flex items-center justify-between rounded-lg border border-dashed border-border p-3 text-sm">
            <span>
              {d.name} <span className="text-xs text-text-faint">— utilise le seuil global</span>
            </span>
            <button
              onClick={() => setOverriding((prev) => new Set(prev).add(d.id))}
              className="text-xs font-semibold text-brand-600"
            >
              Personnaliser
            </button>
          </div>
        );
      })}
    </div>
  );
}
