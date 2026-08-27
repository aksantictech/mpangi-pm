"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";
import { friendlyErrorMessage } from "@/lib/errors";
import type { ActionResult } from "@/app/actions/contracts";

async function requireAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Session expirée, reconnectez-vous." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return { ok: false as const, error: "Action réservée aux administrateurs." };
  return { ok: true as const };
}

export async function createResponsible(formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const full_name = String(formData.get("full_name") ?? "").trim();
  if (!full_name) return { error: "Le nom est obligatoire." };

  const { error } = await supabase.from("responsibles").insert({
    full_name,
    function_title: String(formData.get("function_title") ?? "") || null,
    department_id: String(formData.get("department_id") ?? "") || null,
    phone: String(formData.get("phone") ?? "") || null,
    email: String(formData.get("email") ?? "") || null,
  });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function createDepartment(formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du service est obligatoire." };

  const { error } = await supabase.from("departments").insert({ name });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function markNotificationRead(notificationId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", notificationId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/notifications");
  return {};
}

export async function updateUserRole(profileId: string, role: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

export async function inviteUser(formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  if (!hasServiceRoleKey()) {
    return {
      error:
        "Invitation par e-mail non configurée : ajoutez SUPABASE_SERVICE_ROLE_KEY dans .env.local (voir README) pour l'activer. En attendant, la personne peut créer son propre accès depuis /login.",
    };
  }

  const admin = createAdminClient();
  if (!admin) return { error: "Client d'administration Supabase indisponible." };

  const email = String(formData.get("email") ?? "").trim();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const role = String(formData.get("role") ?? "consultation");
  if (!email) return { error: "L'e-mail est obligatoire." };

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: full_name || email },
  });
  if (error) return { error: friendlyErrorMessage(error.message) };

  if (data.user) {
    await admin.from("profiles").update({ role, full_name: full_name || email }).eq("id", data.user.id);
  }

  revalidatePath("/admin");
  return {};
}
