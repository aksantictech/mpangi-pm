import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase "service role" — usage strictement serveur (Server
 * Actions / Route Handlers uniquement, jamais importé côté client). Sert
 * aux opérations qui nécessitent de contourner la RLS, comme inviter un
 * utilisateur (auth.admin.*). Renvoie null si la clé n'est pas configurée :
 * l'app doit alors dégrader gracieusement la fonctionnalité concernée.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function hasServiceRoleKey() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}
