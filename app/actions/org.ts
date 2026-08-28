"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";
import { friendlyErrorMessage } from "@/lib/errors";
import { PERMISSION_KEYS } from "@/lib/permissions";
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

// ============================================================================
// Services (départements)
// ============================================================================
export async function createDepartment(formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du service est obligatoire." };

  const { error } = await supabase.from("departments").insert({ name });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function updateDepartment(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du service est obligatoire." };

  const { error } = await supabase.from("departments").update({ name }).eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function toggleDepartmentActive(id: string, active: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("departments").update({ active }).eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/responsibles");
  return {};
}

export async function deleteDepartment(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("departments").delete().eq("id", id);
  if (error)
    return {
      error: error.message.includes("foreign key")
        ? "Ce service est encore utilisé par des marchés ou responsables — désactivez-le plutôt que de le supprimer."
        : friendlyErrorMessage(error.message),
    };
  revalidatePath("/responsibles");
  return {};
}

// ============================================================================
// Responsables
// ============================================================================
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

export async function updateResponsible(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const full_name = String(formData.get("full_name") ?? "").trim();
  if (!full_name) return { error: "Le nom est obligatoire." };

  const { error } = await supabase
    .from("responsibles")
    .update({
      full_name,
      function_title: String(formData.get("function_title") ?? "") || null,
      department_id: String(formData.get("department_id") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
    })
    .eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function toggleResponsibleActive(id: string, active: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("responsibles").update({ active }).eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/responsibles");
  return {};
}

export async function deleteResponsible(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("responsibles").delete().eq("id", id);
  if (error)
    return {
      error: error.message.includes("foreign key")
        ? "Ce responsable est encore assigné à des marchés — désactivez-le plutôt que de le supprimer."
        : friendlyErrorMessage(error.message),
    };
  revalidatePath("/responsibles");
  return {};
}

// ============================================================================
// Fournisseurs (providers)
// ============================================================================
export async function createProvider(formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du fournisseur est obligatoire." };

  const ratingRaw = String(formData.get("rating") ?? "").trim();
  const rating = ratingRaw ? Math.min(5, Math.max(1, Number(ratingRaw))) : null;

  const { data, error } = await supabase
    .from("providers")
    .insert({
      name,
      responsible_name: String(formData.get("responsible_name") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      address: String(formData.get("address") ?? "") || null,
      notes: String(formData.get("notes") ?? "") || null,
      logo_url: String(formData.get("logo_url") ?? "") || null,
      rating,
    })
    .select("id")
    .single();
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  revalidatePath("/contracts/new");
  return { id: data.id as string };
}

export async function updateProvider(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du fournisseur est obligatoire." };

  const logoUrl = String(formData.get("logo_url") ?? "");
  const ratingRaw = String(formData.get("rating") ?? "").trim();
  const rating = ratingRaw ? Math.min(5, Math.max(1, Number(ratingRaw))) : null;

  const { error } = await supabase
    .from("providers")
    .update({
      name,
      responsible_name: String(formData.get("responsible_name") ?? "") || null,
      email: String(formData.get("email") ?? "") || null,
      phone: String(formData.get("phone") ?? "") || null,
      address: String(formData.get("address") ?? "") || null,
      notes: String(formData.get("notes") ?? "") || null,
      rating,
      ...(logoUrl ? { logo_url: logoUrl } : {}),
    })
    .eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/responsibles");
  return {};
}

export async function toggleProviderActive(id: string, active: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("providers").update({ active }).eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/responsibles");
  return {};
}

export async function deleteProvider(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("providers").delete().eq("id", id);
  if (error)
    return {
      error: error.message.includes("foreign key")
        ? "Ce fournisseur est référencé sur un marché — désactivez-le plutôt que de le supprimer."
        : friendlyErrorMessage(error.message),
    };
  revalidatePath("/responsibles");
  return {};
}

// ============================================================================
// Types de marché (catégories) — gérés depuis /admin
// ============================================================================
export async function createContractType(formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom du type est obligatoire." };

  const { error } = await supabase.from("contract_types").insert({ name });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  revalidatePath("/contracts/new");
  return {};
}

export async function toggleContractTypeActive(id: string, active: boolean): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase.from("contract_types").update({ active }).eq("id", id);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

export async function deleteContractType(id: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase.from("contract_types").delete().eq("id", id);
  if (error)
    return {
      error: error.message.includes("foreign key")
        ? "Ce type est encore utilisé par des marchés — désactivez-le plutôt que de le supprimer."
        : friendlyErrorMessage(error.message),
    };
  revalidatePath("/admin");
  return {};
}

// ============================================================================
// Notifications
// ============================================================================
export async function markNotificationRead(notificationId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", notificationId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/notifications");
  return {};
}

// ============================================================================
// Administration des utilisateurs
// ============================================================================
export async function updateUserRole(profileId: string, role: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

export async function updateUserRoleLabel(profileId: string, label: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ custom_role_label: label || null })
    .eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

export async function updateUserDetails(profileId: string, formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const first_name = String(formData.get("first_name") ?? "").trim();
  const last_name = String(formData.get("last_name") ?? "").trim();
  const full_name = [first_name, last_name].filter(Boolean).join(" ").trim();

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: first_name || null,
      last_name: last_name || null,
      full_name: full_name || undefined,
      phone: String(formData.get("phone") ?? "") || null,
      department_id: String(formData.get("department_id") ?? "") || null,
    })
    .eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  return {};
}

export async function toggleUserActive(profileId: string, active: boolean): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ active }).eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

export async function toggleUserArchived(profileId: string, archived: boolean): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ archived }).eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };
  revalidatePath("/admin");
  return {};
}

function generatePassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/**
 * Crée directement le compte (e-mail + mot de passe déjà confirmé) — aucun
 * e-mail d'invitation n'est envoyé. L'administrateur communique lui-même
 * l'identifiant et le mot de passe (généré si laissé vide, retourné une
 * seule fois dans la réponse) à la personne concernée.
 */
export async function createUserAccount(formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  if (!hasServiceRoleKey()) {
    return {
      error:
        "Création directe non disponible : ajoutez SUPABASE_SERVICE_ROLE_KEY dans .env.local (voir README). En attendant, la personne peut créer son propre accès depuis /login puis vous lui attribuez un rôle ici.",
    };
  }

  const admin = createAdminClient();
  if (!admin) return { error: "Client d'administration Supabase indisponible." };

  const email = String(formData.get("email") ?? "").trim();
  const first_name = String(formData.get("first_name") ?? "").trim();
  const last_name = String(formData.get("last_name") ?? "").trim();
  const full_name = [first_name, last_name].filter(Boolean).join(" ").trim() || email;
  const role = String(formData.get("role") ?? "consultation");
  const phone = String(formData.get("phone") ?? "") || null;
  const department_id = String(formData.get("department_id") ?? "") || null;
  const providedPassword = String(formData.get("password") ?? "").trim();
  if (!email) return { error: "L'e-mail est obligatoire." };
  if (providedPassword && providedPassword.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const password = providedPassword || generatePassword();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error) return { error: friendlyErrorMessage(error.message) };

  if (data.user) {
    await admin
      .from("profiles")
      .update({ role, full_name, first_name: first_name || null, last_name: last_name || null, phone, department_id })
      .eq("id", data.user.id);
  }

  revalidatePath("/admin");
  return { password };
}

/**
 * Réinitialise le mot de passe d'un utilisateur existant. Laisser le champ
 * vide génère un mot de passe aléatoire, retourné une seule fois (à
 * communiquer à la personne).
 */
export async function updateUserPassword(profileId: string, formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  if (!hasServiceRoleKey()) {
    return { error: "Réinitialisation indisponible : ajoutez SUPABASE_SERVICE_ROLE_KEY dans .env.local (voir README)." };
  }

  const admin = createAdminClient();
  if (!admin) return { error: "Client d'administration Supabase indisponible." };

  const providedPassword = String(formData.get("password") ?? "").trim();
  if (providedPassword && providedPassword.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const password = providedPassword || generatePassword();

  const { error } = await admin.auth.admin.updateUserById(profileId, { password });
  if (error) return { error: friendlyErrorMessage(error.message) };

  return { password };
}

/**
 * Permissions additionnelles accordées à un compte en plus de son rôle de
 * base (ex. autoriser un "consultation" à saisir des marchés sans le
 * promouvoir gestionnaire). Réservé à l'admin ; `manage_users` n'existe
 * volontairement pas ici pour éviter toute escalade vers l'administration
 * complète des comptes via une simple case à cocher.
 */
export async function updateUserPermissions(profileId: string, permissions: Record<string, boolean>): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const cleaned: Record<string, boolean> = {};
  for (const key of PERMISSION_KEYS) {
    if (permissions[key]) cleaned[key] = true;
  }

  const { error } = await supabase.from("profiles").update({ extra_permissions: cleaned }).eq("id", profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  return {};
}

// ============================================================================
// Seuils d'alerte (alert_thresholds) — global (department_id null) ou par
// service. Remplace l'édition directe dans Supabase.
// ============================================================================
export async function upsertAlertThreshold(departmentId: string | null, formData: FormData): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const pre_alert_days = Number(formData.get("pre_alert_days") ?? 30);
  const alert_days = Number(formData.get("alert_days") ?? 15);
  const critical_days = Number(formData.get("critical_days") ?? 7);

  if (![pre_alert_days, alert_days, critical_days].every((n) => Number.isInteger(n) && n > 0)) {
    return { error: "Les seuils doivent être des nombres entiers positifs." };
  }
  if (!(critical_days < alert_days && alert_days < pre_alert_days)) {
    return { error: "L'ordre doit être respecté : critique < alerte < pré-alerte (ex. 7 < 15 < 30)." };
  }

  // NULL n'est jamais égal à NULL pour une contrainte UNIQUE : upsert avec
  // onConflict ne détecterait pas la ligne globale existante et en créerait
  // une deuxième. On cherche/maj manuellement pour ce cas précis.
  const existingQuery = supabase.from("alert_thresholds").select("id");
  const { data: existing } = departmentId
    ? await existingQuery.eq("department_id", departmentId).maybeSingle()
    : await existingQuery.is("department_id", null).maybeSingle();

  const { error } = existing
    ? await supabase.from("alert_thresholds").update({ pre_alert_days, alert_days, critical_days }).eq("id", existing.id)
    : await supabase.from("alert_thresholds").insert({ department_id: departmentId, pre_alert_days, alert_days, critical_days });
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath("/contracts");
  return {};
}

export async function deleteAlertThreshold(departmentId: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const { error } = await supabase.from("alert_thresholds").delete().eq("department_id", departmentId);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  return {};
}

/**
 * Supprime définitivement le compte (auth.users — la ligne profiles est
 * retirée en cascade). Contrairement à Archiver, cette action est
 * irréversible : les marchés/paiements déjà créés par cette personne
 * restent intacts (created_by devient orphelin, ce qui est voulu — on ne
 * supprime jamais l'historique métier).
 */
export async function deleteUserAccount(profileId: string): Promise<ActionResult> {
  const guard = await requireAdmin();
  if (!guard.ok) return { error: guard.error };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user?.id === profileId) return { error: "Vous ne pouvez pas supprimer votre propre compte." };

  if (!hasServiceRoleKey()) {
    return { error: "Suppression indisponible : ajoutez SUPABASE_SERVICE_ROLE_KEY dans .env.local (voir README)." };
  }
  const admin = createAdminClient();
  if (!admin) return { error: "Client d'administration Supabase indisponible." };

  const { error } = await admin.auth.admin.deleteUser(profileId);
  if (error) return { error: friendlyErrorMessage(error.message) };

  revalidatePath("/admin");
  return {};
}
