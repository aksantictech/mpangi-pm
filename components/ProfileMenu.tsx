"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  gestionnaire: "Responsable / Gestionnaire",
  direction: "Direction / Superviseur",
  consultation: "Consultation",
};

export function ProfileMenu({
  userName,
  userRole,
  avatarUrl,
}: {
  userName: string;
  userRole: string;
  avatarUrl: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 flex-none items-center justify-center overflow-hidden rounded-full bg-brand-100 text-[12.5px] font-semibold text-brand-700"
        title={`${userName} — ${userRole}`}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initials(userName)
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-20 w-64 overflow-hidden rounded-md border border-border bg-surface shadow-card">
          <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-3">
            <div className="flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initials(userName)
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold">{userName}</div>
              <div className="text-[11px] text-text-faint">{ROLE_LABELS[userRole] ?? userRole}</div>
            </div>
          </div>

          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] hover:bg-surface-2"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-none text-text-faint">
              <circle cx="8" cy="5.2" r="2.6" stroke="currentColor" strokeWidth="1.3" />
              <path d="M2.5 14c0-2.8 2.5-4.6 5.5-4.6S13.5 11.2 13.5 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            Mon profil &amp; photo
          </Link>
          <Link
            href="/settings?tab=password"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] hover:bg-surface-2"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-none text-text-faint">
              <rect x="3" y="7.2" width="10" height="6.5" rx="1.3" stroke="currentColor" strokeWidth="1.3" />
              <path d="M5.2 7.2V5a2.8 2.8 0 0 1 5.6 0v2.2" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            Changer le mot de passe
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 border-t border-border px-3.5 py-2.5 text-left text-[13px] text-crit-600 hover:bg-surface-2"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="flex-none">
              <path d="M6.2 2.5H3.8a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M9.8 5.2 13 8l-3.2 2.8M13 8H5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
