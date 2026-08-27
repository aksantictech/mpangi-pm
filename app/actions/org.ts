"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyErrorMessage } from "@/lib/errors";
import type { ActionResult } from "@/app/actions/contracts";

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
