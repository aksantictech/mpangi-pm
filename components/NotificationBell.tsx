"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import type { NotificationRow } from "@/types/database";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(8);
      if (active) {
        setNotifications((data ?? []) as NotificationRow[]);
        setLoading(false);
      }
    }
    load();

    // rafraîchit à intervalle raisonnable — pas de websocket nécessaire pour un MVP léger
    const interval = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative flex h-8 w-8 flex-none items-center justify-center rounded-full border border-border bg-surface-2 hover:bg-surface"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M8 1.6c-1.9 0-3.2 1.5-3.2 3.4v1.8c0 .6-.2 1.2-.6 1.7l-.8 1c-.4.5-.1 1.3.5 1.3h8.2c.6 0 .9-.8.5-1.3l-.8-1c-.4-.5-.6-1.1-.6-1.7V5c0-1.9-1.3-3.4-3.2-3.4Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M6.4 12.6a1.7 1.7 0 0 0 3.2 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-crit-600 px-1 text-[9.5px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-20 w-80 overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <span className="text-[13px] font-semibold">Notifications</span>
            {unread > 0 && <span className="text-[11px] text-text-faint">{unread} non lue(s)</span>}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && <p className="px-3.5 py-4 text-xs text-text-faint">Chargement…</p>}
            {!loading && notifications.length === 0 && (
              <p className="px-3.5 py-4 text-xs text-text-faint">Aucune notification pour le moment.</p>
            )}
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.contract_id ? `/contracts/${n.contract_id}` : "/notifications"}
                onClick={() => setOpen(false)}
                className={`flex gap-2.5 border-b border-border px-3.5 py-2.5 text-xs last:border-0 hover:bg-surface-2 ${
                  n.read ? "" : "bg-brand-50"
                }`}
              >
                <span className={`mt-1 h-1.5 w-1.5 flex-none rounded-full ${n.read ? "bg-border-strong" : "bg-crit-600"}`} />
                <span>
                  <span className="block font-medium text-text">{n.message}</span>
                  <span className="text-text-faint">{formatDate(n.created_at)}</span>
                </span>
              </Link>
            ))}
          </div>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-border px-3.5 py-2.5 text-center text-xs font-semibold text-brand-600 hover:bg-surface-2"
          >
            Voir toutes les notifications
          </Link>
        </div>
      )}
    </div>
  );
}
