import { formatAmount, formatDate } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/delays";
import type { AuditLog, ContractCurrency, ContractStatus } from "@/types/database";

const ACTION_LABELS: Record<string, string> = {
  marche_cree: "Marché créé",
  changement_statut: "Changement de statut",
  changement_responsable: "Changement de responsable",
  modification_dates_montants: "Dates ou montants modifiés",
  modification_intitule_categorie: "Intitulé ou catégorie modifié(e)",
  modification_observations: "Observations modifiées",
  paiement_enregistre: "Paiement enregistré",
  soumissionnaire_ajoute: "Soumissionnaire ajouté",
  gagnant_designe: "Fournisseur retenu désigné",
  rappel_envoye: "Rappel envoyé au responsable",
  commentaire_ajoute: "Commentaire ajouté",
};

type Kind = "milestone-past" | "milestone-future" | "payment" | "status" | "winner" | "reminder" | "comment" | "neutral";

interface TimelineEvent {
  date: string;
  title: string;
  detail?: string;
  kind: Kind;
}

const KIND_STYLE: Record<Kind, { dot: string; icon: string }> = {
  "milestone-past": { dot: "bg-violet-600", icon: "◆" },
  "milestone-future": { dot: "border-2 border-dashed border-violet-400 bg-surface", icon: "◇" },
  payment: { dot: "bg-ok-600", icon: "$" },
  status: { dot: "bg-brand-600", icon: "→" },
  winner: { dot: "bg-warn-600", icon: "★" },
  reminder: { dot: "bg-warn-600", icon: "!" },
  comment: { dot: "bg-text-faint", icon: "…" },
  neutral: { dot: "bg-border-strong", icon: "•" },
};

function eventFromLog(log: AuditLog, currency: ContractCurrency): TimelineEvent {
  const d = (log.details ?? {}) as Record<string, unknown>;
  switch (log.action) {
    case "paiement_enregistre":
      return {
        date: log.created_at,
        title: "Paiement enregistré",
        detail: typeof d.amount === "number" ? formatAmount(d.amount, currency) : undefined,
        kind: "payment",
      };
    case "changement_statut": {
      const ancien = STATUS_LABELS[d.ancien as ContractStatus] ?? String(d.ancien ?? "");
      const nouveau = STATUS_LABELS[d.nouveau as ContractStatus] ?? String(d.nouveau ?? "");
      return { date: log.created_at, title: "Changement de statut", detail: `${ancien} → ${nouveau}`, kind: "status" };
    }
    case "soumissionnaire_ajoute":
      return {
        date: log.created_at,
        title: "Soumissionnaire ajouté",
        detail: typeof d.company_name === "string" ? d.company_name : undefined,
        kind: "neutral",
      };
    case "gagnant_designe":
      return {
        date: log.created_at,
        title: "Fournisseur retenu désigné",
        detail: typeof d.company_name === "string" ? d.company_name : undefined,
        kind: "winner",
      };
    case "rappel_envoye":
      return { date: log.created_at, title: "Rappel envoyé au responsable", kind: "reminder" };
    case "commentaire_ajoute":
      return {
        date: log.created_at,
        title: "Commentaire ajouté",
        detail: typeof d.extrait === "string" ? `« ${d.extrait} »` : undefined,
        kind: "comment",
      };
    default:
      return { date: log.created_at, title: ACTION_LABELS[log.action] ?? log.action, kind: "neutral" };
  }
}

export function ContractTimeline({
  launchDate,
  submissionDate,
  signatureDate,
  dueDate,
  currency,
  logs,
}: {
  launchDate: string | null;
  submissionDate: string | null;
  signatureDate: string | null;
  dueDate: string;
  currency: ContractCurrency;
  logs: AuditLog[];
}) {
  const now = Date.now();

  const milestones: TimelineEvent[] = [
    launchDate && { date: launchDate, title: "Lancement de l'offre", kind: "milestone-past" as Kind },
    submissionDate && { date: submissionDate, title: "Soumission de l'offre", kind: "milestone-past" as Kind },
    signatureDate && { date: signatureDate, title: "Signature du contrat", kind: "milestone-past" as Kind },
    {
      date: dueDate,
      title: "Échéance contractuelle",
      kind: (new Date(dueDate).getTime() > now ? "milestone-future" : "milestone-past") as Kind,
    },
  ].filter(Boolean) as TimelineEvent[];

  const events = [...milestones, ...logs.map((l) => eventFromLog(l, currency))].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <div className="rounded-md border border-border bg-surface shadow-card">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-[14.5px] font-semibold">Historique du marché</h3>
      </div>
      <div className="p-4">
        {events.length === 0 && <p className="text-sm text-text-faint">Aucun évènement enregistré.</p>}
        <ol className="relative flex flex-col gap-4 pl-1">
          {events.length > 1 && (
            <div className="absolute bottom-3 left-[7px] top-3 w-px bg-border" aria-hidden />
          )}
          {events.map((ev, i) => {
            const style = KIND_STYLE[ev.kind];
            const future = ev.kind === "milestone-future";
            return (
              <li key={i} className="relative flex gap-3">
                <span
                  className={`z-10 mt-0.5 flex h-3.5 w-3.5 flex-none items-center justify-center rounded-full text-[8px] font-bold text-white ${style.dot}`}
                />
                <div className={future ? "opacity-70" : ""}>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[12.5px] font-semibold">{ev.title}</span>
                    {future && (
                      <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-violet-700">
                        À venir
                      </span>
                    )}
                  </div>
                  {ev.detail && <div className="text-[12px] text-text-muted">{ev.detail}</div>}
                  <div className="text-[11px] text-text-faint">{formatDate(ev.date)}</div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
