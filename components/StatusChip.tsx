import { STATUS_LABELS } from "@/lib/delays";
import type { ContractStatus } from "@/types/database";

const STYLES: Record<ContractStatus, string> = {
  brouillon: "bg-surface-2 text-text-muted border border-border-strong",
  en_cours: "bg-brand-100 text-brand-700",
  a_surveiller: "bg-warn-100 text-warn-600",
  en_retard: "bg-crit-100 text-crit-600",
  suspendu: "bg-neutral2-100 text-neutral2-600",
  cloture: "bg-ok-100 text-ok-600",
  annule: "bg-surface-2 text-text-faint line-through",
};

export function StatusChip({ status }: { status: ContractStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold before:h-1.5 before:w-1.5 before:rounded-full before:bg-current ${STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
