import type { ContractStatus, DelayBucket } from "@/types/database";

export interface DelayThresholds {
  preAlertDays: number;
  alertDays: number;
  criticalDays: number;
}

export const DEFAULT_THRESHOLDS: DelayThresholds = {
  preAlertDays: 30,
  alertDays: 15,
  criticalDays: 7,
};

const TERMINAL_STATUSES: ContractStatus[] = ["cloture", "annule", "suspendu", "brouillon"];

/** Nombre de jours entre aujourd'hui et une date cible (négatif si passée). */
export function daysUntil(targetDate: string | Date, today: Date = new Date()): number {
  const target = typeof targetDate === "string" ? new Date(targetDate) : targetDate;
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const end = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((end - start) / 86_400_000);
}

/**
 * Reproduit côté client la logique de la vue SQL `v_contracts_delay`,
 * pour l'affichage immédiat pendant la saisie ou en mode hors-ligne.
 */
export function computeDelayBucket(
  dueDate: string,
  status: ContractStatus,
  thresholds: DelayThresholds = DEFAULT_THRESHOLDS
): { bucket: DelayBucket; daysRemaining: number; daysLate: number } {
  const diff = daysUntil(dueDate);

  if (TERMINAL_STATUSES.includes(status)) {
    return { bucket: status, daysRemaining: diff, daysLate: 0 };
  }

  if (diff < 0) {
    return { bucket: "en_retard", daysRemaining: diff, daysLate: -diff };
  }
  if (diff <= thresholds.criticalDays) {
    return { bucket: "critique", daysRemaining: diff, daysLate: 0 };
  }
  if (diff <= thresholds.alertDays) {
    return { bucket: "alerte", daysRemaining: diff, daysLate: 0 };
  }
  if (diff <= thresholds.preAlertDays) {
    return { bucket: "pre_alerte", daysRemaining: diff, daysLate: 0 };
  }
  return { bucket: "normal", daysRemaining: diff, daysLate: 0 };
}

export const STATUS_LABELS: Record<ContractStatus, string> = {
  brouillon: "Brouillon",
  en_cours: "En cours",
  a_surveiller: "À surveiller",
  en_retard: "En retard",
  suspendu: "Suspendu",
  cloture: "Clôturé",
  annule: "Annulé",
};

export const DELAY_LABELS: Record<string, string> = {
  normal: "Échéance éloignée",
  pre_alerte: "À surveiller",
  alerte: "Attention",
  critique: "Urgent",
  en_retard: "En retard",
};
