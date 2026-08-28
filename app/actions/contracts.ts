"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyErrorMessage } from "@/lib/errors";
import type { ContractCurrency, ContractStatus } from "@/types/database";

export interface ActionResult {
  error?: string;
  id?: string;
  password?: string;
}

export async function createContract(formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée, reconnectez-vous." };

  const payload = {
    code: String(formData.get("code") ?? "").trim(),
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "") || null,
    category_id: String(formData.get("category_id") ?? "") || null,
    department_id: String(formData.get("department_id") ?? "") || null,
    primary_responsible_id: String(formData.get("primary_responsible_id") ?? ""),
    launch_date: String(formData.get("launch_date") ?? "") || null,
    submission_date: String(formData.get("submission_date") ?? "") || null,
    signature_date: String(formData.get("signature_date") ?? "") || null,
    due_date: String(formData.get("due_date") ?? ""),
    duration_days: formData.get("duration_days") ? Number(formData.get("duration_days")) : null,
    amount_total: Number(formData.get("amount_total") ?? 0),
    currency: (String(formData.get("currency") ?? "USD") as ContractCurrency),
    status: (String(formData.get("status") ?? "brouillon") as ContractStatus),
    notes: String(formData.get("notes") ?? "") || null,
    created_by: user.id,
  };

  if (!payload.code || !payload.title || !payload.due_date || !payload.primary_responsible_id) {
    return { error: "Code, intitulé, responsable principal et échéance sont obligatoires." };
  }

  const { data, error } = await supabase.from("contracts").insert(payload).select("id").single();
  if (error) return { error: friendlyErrorMessage(error.message) };

  const contractId = data.id as string;

  // Soumissionnaires saisis directement à la création (voir NewContractForm) :
  // sérialisés en JSON depuis le formulaire, insérés une fois le marché créé.
  const biddersRaw = String(formData.get("bidders_json") ?? "");
  if (biddersRaw) {
    try {
      const bidders = JSON.parse(biddersRaw) as Array<{
        provider_id?: string;
        company_name: string;
        contact_name?: string;
        phone?: string;
        email?: string;
        offer_amount?: number | null;
        is_winner?: boolean;
      }>;
      if (bidders.length > 0) {
        await supabase.from("bidders").insert(
          bidders
            .filter((b) => b.company_name?.trim())
            .map((b) => ({
              contract_id: contractId,
              provider_id: b.provider_id || null,
              company_name: b.company_name,
              contact_name: b.contact_name || null,
              phone: b.phone || null,
              email: b.email || null,
              offer_amount: b.offer_amount ?? null,
              is_winner: Boolean(b.is_winner),
            }))
        );
      }
    } catch {
      // JSON invalide : on ignore silencieusement les soumissionnaires plutôt
      // que de faire échouer la création du marché déjà enregistrée.
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/contracts");
  return { id: contractId };
}

export async function updateContractStatus(contractId: string, status: ContractStatus): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("contracts").update({ status }).eq("id", contractId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath(`/contracts/${contractId}`);
  revalidatePath("/contracts");
  revalidatePath("/dashboard");
  return {};
}

export async function addPayment(contractId: string, formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée, reconnectez-vous." };

  const amount = Number(formData.get("amount") ?? 0);
  const payment_date = String(formData.get("payment_date") ?? "") || new Date().toISOString().slice(0, 10);
  const note = String(formData.get("note") ?? "") || null;

  if (!amount || amount <= 0) return { error: "Le montant doit être supérieur à zéro." };

  const { error } = await supabase
    .from("payments")
    .insert({ contract_id: contractId, amount, payment_date, note, created_by: user.id });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath(`/contracts/${contractId}`);
  revalidatePath("/dashboard");
  return {};
}

export async function addBidder(contractId: string, formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const company_name = String(formData.get("company_name") ?? "").trim();
  if (!company_name) return { error: "Le nom du soumissionnaire est obligatoire." };

  const { error } = await supabase.from("bidders").insert({
    contract_id: contractId,
    provider_id: String(formData.get("provider_id") ?? "") || null,
    company_name,
    contact_name: String(formData.get("contact_name") ?? "") || null,
    phone: String(formData.get("phone") ?? "") || null,
    email: String(formData.get("email") ?? "") || null,
    offer_amount: formData.get("offer_amount") ? Number(formData.get("offer_amount")) : null,
  });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath(`/contracts/${contractId}`);
  return {};
}

export async function setWinner(contractId: string, bidderId: string): Promise<ActionResult> {
  const supabase = createClient();
  await supabase.from("bidders").update({ is_winner: false }).eq("contract_id", contractId);
  const { error } = await supabase.from("bidders").update({ is_winner: true }).eq("id", bidderId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath(`/contracts/${contractId}`);
  revalidatePath("/contracts");
  return {};
}

/**
 * Envoie un rappel manuel au responsable principal du marché (et à la
 * direction du même service) — en plus des alertes automatiques du moteur
 * de délais. Utile pour relancer immédiatement sans attendre le prochain
 * passage planifié de generate_alerts().
 */
export async function sendReminder(contractId: string): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée, reconnectez-vous." };

  const { data: contract } = await supabase
    .from("v_contracts_delay")
    .select("code, title, department_id, days_late, days_remaining, delay_bucket, responsibles:primary_responsible_id(profile_id)")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) return { error: "Marché introuvable." };

  const late = contract.delay_bucket === "en_retard";
  const message = late
    ? `Rappel : le marché ${contract.code} est en retard de ${contract.days_late} jour(s) — ${contract.title}`
    : `Rappel : le marché ${contract.code} approche de son échéance (${contract.days_remaining} j) — ${contract.title}`;

  const recipients = new Set<string>();
  const responsibleRow = contract.responsibles as unknown as { profile_id: string | null } | { profile_id: string | null }[] | null;
  const responsibleProfileId = Array.isArray(responsibleRow) ? responsibleRow[0]?.profile_id : responsibleRow?.profile_id;
  if (responsibleProfileId) recipients.add(responsibleProfileId);

  const { data: directionProfiles } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "direction")
    .or(`department_id.eq.${contract.department_id},department_id.is.null`);
  for (const p of directionProfiles ?? []) recipients.add(p.id);

  if (recipients.size === 0) return { error: "Aucun destinataire trouvé (responsable sans compte utilisateur)." };

  const { error } = await supabase
    .from("notifications")
    .insert(Array.from(recipients).map((user_id) => ({ user_id, contract_id: contractId, message })));
  if (error) return { error: friendlyErrorMessage(error.message) };

  await supabase
    .from("audit_logs")
    .insert({ contract_id: contractId, user_id: user.id, action: "rappel_envoye", details: { destinataires: recipients.size } });

  revalidatePath(`/contracts/${contractId}`);
  return {};
}

export async function addComment(contractId: string, message: string): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée, reconnectez-vous." };
  if (!message.trim()) return { error: "Le commentaire ne peut pas être vide." };

  const { error } = await supabase
    .from("contract_comments")
    .insert({ contract_id: contractId, user_id: user.id, message: message.trim() });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath(`/contracts/${contractId}`);
  return {};
}
