"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const WATCHED_TABLES = ["contracts", "payments", "bidders", "notifications", "contract_comments", "audit_logs"] as const;

/**
 * Écoute les changements Supabase Realtime sur les tables clés et rafraîchit
 * la page (Server Components) dès qu'un autre poste/onglet modifie une
 * donnée — pour que le tableau de bord, la liste des marchés, etc. restent
 * à jour sans rechargement manuel. Nécessite que ces tables soient ajoutées
 * à la publication `supabase_realtime` côté Supabase (voir migration 0007).
 */
export function RealtimeRefresher() {
  const router = useRouter();
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();

    // Regroupe les rafraîchissements rapprochés (ex. plusieurs lignes
    // insérées dans la même transaction) en un seul appel.
    function scheduleRefresh() {
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = setTimeout(() => router.refresh(), 400);
    }

    const channel = supabase.channel("mpangi-pm-realtime");
    for (const table of WATCHED_TABLES) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, scheduleRefresh);
    }
    channel.subscribe();

    return () => {
      if (timeout.current) clearTimeout(timeout.current);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
