"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyErrorMessage } from "@/lib/errors";
import type { ContractCurrency, ContractStatus } from "@/types/database";

export interface ActionResult {
  error?: string;
  id?: string;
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
    category: String(formData.get("category") ?? "") || null,
    department_id: String(formData.get("department_id") ?? "") || null,
    primary_responsible_id: String(formData.get("primary_responsible_id") ?? ""),
    launch_date: String(formData.get("launch_date") ?? "") || null,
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

  revalidatePath("/dashboard");
  revalidatePath("/contracts");
  return { id: data.id as string };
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
