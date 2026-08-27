const TONES = {
  brand: { icon: "bg-brand-100 text-brand-700", value: "", border: "border-l-brand-600" },
  ok: { icon: "bg-ok-100 text-ok-600", value: "text-ok-600", border: "border-l-ok-600" },
  warn: { icon: "bg-warn-100 text-warn-600", value: "text-warn-600", border: "border-l-warn-600" },
  crit: { icon: "bg-crit-100 text-crit-600", value: "text-crit-600", border: "border-l-crit-600" },
} as const;

export function KpiCard({
  label,
  value,
  delta,
  tone = "brand",
}: {
  label: string;
  value: string;
  delta?: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div
      className={`flex flex-col gap-1.5 rounded-md border border-l-4 border-border bg-gradient-to-b from-surface to-surface-2 p-4 shadow-card ${TONES[tone].border}`}
    >
      <span className="text-xs font-medium text-text-muted">{label}</span>
      <span className={`num text-[26px] font-semibold tracking-tight ${TONES[tone].value || "text-brand-900"}`}>
        {value}
      </span>
      {delta && <span className="text-[11.5px] text-text-faint">{delta}</span>}
    </div>
  );
}
