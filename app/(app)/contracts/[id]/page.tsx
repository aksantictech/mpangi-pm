import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusChip } from "@/components/StatusChip";
import { DelayChip } from "@/components/DelayChip";
import { StatusSelect } from "@/components/StatusSelect";
import { PaymentForm } from "@/components/PaymentForm";
import { BidderForm } from "@/components/BidderForm";
import { SetWinnerButton } from "@/components/SetWinnerButton";
import { PrintButton } from "@/components/PrintButton";
import { ReminderButton } from "@/components/ReminderButton";
import { CommentsSection } from "@/components/CommentsSection";
import { formatAmount, formatDate } from "@/lib/format";
import type { AuditLog, Bidder, ContractComment, ContractWithDelay, Payment, Provider } from "@/types/database";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  marche_cree: "Marché créé",
  changement_statut: "Changement de statut",
  changement_responsable: "Changement de responsable",
  modification_dates_montants: "Modification des dates ou montants",
  modification_intitule_categorie: "Intitulé ou catégorie modifié(e)",
  modification_observations: "Observations modifiées",
  paiement_enregistre: "Paiement enregistré",
  soumissionnaire_ajoute: "Soumissionnaire ajouté",
  gagnant_designe: "Gagnant désigné",
  rappel_envoye: "Rappel envoyé au responsable",
  commentaire_ajoute: "Commentaire ajouté",
};

export default async function ContractDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: contract } = await supabase
    .from("v_contracts_delay")
    .select(
      "*, departments:department_id(id, name), responsibles:primary_responsible_id(id, full_name, phone, email), contract_types:category_id(id, name)"
    )
    .eq("id", params.id)
    .maybeSingle();

  if (!contract) notFound();

  const c = contract as ContractWithDelay;

  const [{ data: bidders }, { data: payments }, { data: logs }, { data: providers }, { data: comments }] = await Promise.all([
    supabase.from("bidders").select("*").eq("contract_id", c.id).order("offer_amount", { ascending: true }),
    supabase.from("payments").select("*").eq("contract_id", c.id).order("payment_date", { ascending: false }),
    supabase.from("audit_logs").select("*").eq("contract_id", c.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("providers").select("*").eq("active", true).order("name"),
    supabase
      .from("contract_comments")
      .select("*, profiles:user_id(full_name)")
      .eq("contract_id", c.id)
      .order("created_at", { ascending: true }),
  ]);

  const canRemind = c.delay_bucket === "en_retard" || c.delay_bucket === "critique";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-border bg-surface p-5 shadow-card">
        <div>
          <div className="font-mono text-xs text-text-faint">
            {c.code} · {c.departments?.name ?? "Service non défini"}
          </div>
          <h1 className="mt-0.5 max-w-xl font-display text-xl font-semibold text-balance">{c.title}</h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <StatusChip status={c.status} />
            <DelayChip bucket={c.delay_bucket} daysRemaining={c.days_remaining} daysLate={c.days_late} />
            <span className="no-print">
              <StatusSelect contractId={c.id} status={c.status} />
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <Stat label="Échéance contractuelle" value={formatDate(c.due_date)} />
          <Stat
            label={c.delay_bucket === "en_retard" ? "Retard" : "Jours restants"}
            value={c.delay_bucket === "en_retard" ? `${c.days_late} jours` : `${c.days_remaining} jours`}
            critical={c.delay_bucket === "en_retard"}
          />
          <Stat label="Responsable principal" value={c.responsibles?.full_name ?? "—"} mono={false} />
          <Stat label="Solde restant" value={formatAmount(c.balance, c.currency)} critical={c.balance > 0} />
          <div className="flex items-end gap-2">
            {canRemind && <ReminderButton contractId={c.id} />}
            <PrintButton label="Imprimer" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <div className="rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border px-4 py-3">
            <h3 className="text-[14.5px] font-semibold">Informations du marché</h3>
          </div>
          <dl className="p-4">
            <Row k="Type / catégorie" v={c.contract_types?.name ?? "—"} />
            <Row k="Service concerné" v={c.departments?.name ?? "—"} />
            <Row k="Date de lancement de l'offre" v={formatDate(c.launch_date)} mono />
            <Row k="Date de soumission de l'offre" v={formatDate(c.submission_date)} mono />
            <Row k="Date de signature du contrat" v={formatDate(c.signature_date)} mono />
            <Row k="Durée prévue" v={c.duration_days ? `${c.duration_days} jours` : "—"} mono />
            <Row k="Responsable — contact" v={c.responsibles?.email ?? c.responsibles?.phone ?? "—"} />
            <Row k="Montant total" v={formatAmount(c.amount_total, c.currency)} mono />
            <Row k="Montant payé" v={formatAmount(c.amount_paid, c.currency)} mono />
            <Row k="Solde restant" v={formatAmount(c.balance, c.currency)} mono strong />
          </dl>
          {c.notes && (
            <div className="border-t border-border p-4 text-sm text-text-muted">
              <span className="font-semibold text-text">Observations : </span>
              {c.notes}
            </div>
          )}
        </div>

        <div className="rounded-md border border-border bg-surface shadow-card">
          <div className="border-b border-border px-4 py-3">
            <h3 className="text-[14.5px] font-semibold">Paiements</h3>
          </div>
          <div className="flex flex-col gap-2 p-4">
            {(payments as Payment[] | null)?.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-dashed border-border pb-2 text-sm last:border-0">
                <div>
                  <div className="num font-semibold">{formatAmount(p.amount, c.currency)}</div>
                  <div className="text-[11.5px] text-text-faint">{p.note}</div>
                </div>
                <div className="num text-xs text-text-muted">{formatDate(p.payment_date)}</div>
              </div>
            ))}
            {(!payments || payments.length === 0) && <p className="text-sm text-text-faint">Aucun paiement enregistré.</p>}
            <div className="no-print">
              <PaymentForm contractId={c.id} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-md border border-border bg-surface shadow-card">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-[14.5px] font-semibold">Soumissionnaires &amp; attribution</h3>
        </div>
        <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
          {(bidders as Bidder[] | null)?.map((b) => (
            <div
              key={b.id}
              className={`flex flex-col gap-1.5 rounded-lg border p-3 ${
                b.is_winner ? "border-violet-600 bg-violet-100" : "border-border bg-surface-2"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{b.company_name}</span>
                {b.is_winner ? (
                  <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white">
                    ★ Gagnant
                  </span>
                ) : (
                  <span className="no-print">
                    <SetWinnerButton contractId={c.id} bidderId={b.id} />
                  </span>
                )}
              </div>
              <div className="text-xs text-text-muted">
                {b.contact_name && <>Contact : {b.contact_name}<br /></>}
                {[b.phone, b.email].filter(Boolean).join(" · ") || "Coordonnées non renseignées"}
              </div>
              {b.offer_amount != null && (
                <div className="num text-sm font-semibold">Offre : {formatAmount(b.offer_amount, c.currency)}</div>
              )}
            </div>
          ))}
          <div className="no-print col-span-full">
            <BidderForm contractId={c.id} providers={(providers ?? []) as Provider[]} />
          </div>
          {(!bidders || bidders.length === 0) && (
            <p className="col-span-full text-sm text-text-faint">Aucun soumissionnaire enregistré pour ce marché.</p>
          )}
        </div>
      </div>

      <CommentsSection
        contractId={c.id}
        comments={(comments ?? []) as (ContractComment & { profiles: { full_name: string } | null })[]}
      />

      <div className="rounded-md border border-border bg-surface shadow-card">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-[14.5px] font-semibold">Historique</h3>
        </div>
        <div className="flex flex-col gap-3 p-4">
          {(logs as AuditLog[] | null)?.map((log) => (
            <div key={log.id} className="flex gap-3">
              <div className="mt-1 h-2 w-2 flex-none rounded-full bg-brand-600" />
              <div>
                <div className="text-[12.5px] font-semibold">{ACTION_LABELS[log.action] ?? log.action}</div>
                <div className="text-[11.5px] text-text-faint">{formatDate(log.created_at)}</div>
              </div>
            </div>
          ))}
          {(!logs || logs.length === 0) && <p className="text-sm text-text-faint">Aucune action enregistrée.</p>}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, critical, mono = true }: { label: string; value: string; critical?: boolean; mono?: boolean }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-text-faint">{label}</div>
      <div className={`text-lg font-semibold ${mono ? "num" : "font-body"} ${critical ? "text-crit-600" : ""}`}>{value}</div>
    </div>
  );
}

function Row({ k, v, mono, strong }: { k: string; v: string; mono?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-dashed border-border py-1.5 text-sm last:border-0">
      <span className="text-text-muted">{k}</span>
      <span className={`text-right font-medium ${mono ? "num" : ""} ${strong ? "text-crit-600" : ""}`}>{v}</span>
    </div>
  );
}
