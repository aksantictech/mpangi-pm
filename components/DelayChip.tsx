import type { DelayBucket } from "@/types/database";

const STYLES: Record<string, string> = {
  normal: "bg-ok-100 text-ok-600",
  pre_alerte: "bg-warn-100 text-warn-600",
  alerte: "bg-warn-100 text-warn-600",
  critique: "bg-crit-100 text-crit-600",
  en_retard: "bg-crit-600 text-white",
  cloture: "bg-surface-2 text-text-faint",
  annule: "bg-surface-2 text-text-faint",
  suspendu: "bg-surface-2 text-text-faint",
  brouillon: "bg-surface-2 text-text-faint",
};

export function DelayChip({
  bucket,
  daysRemaining,
  daysLate,
}: {
  bucket: DelayBucket;
  daysRemaining: number;
  daysLate: number;
}) {
  const style = STYLES[bucket] ?? STYLES.normal;
  let label: string;

  if (bucket === "en_retard") label = `+${daysLate} j`;
  else if (["cloture", "annule", "brouillon", "suspendu"].includes(bucket)) label = "—";
  else label = `J-${daysRemaining}`;

  return (
    <span className={`num inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${style}`}>{label}</span>
  );
}
