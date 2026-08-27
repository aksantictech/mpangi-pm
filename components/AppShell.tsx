"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/dashboard", label: "Tableau de bord", group: "Pilotage" },
  { href: "/contracts", label: "Marchés", group: "Pilotage" },
  { href: "/notifications", label: "Notifications", group: "Organisation" },
  { href: "/responsibles", label: "Responsables & services", group: "Organisation" },
  { href: "/admin", label: "Administration", group: "Organisation" },
];

export function AppShell({
  children,
  userName,
  userRole,
}: {
  children: React.ReactNode;
  userName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const grouped = NAV.reduce<Record<string, typeof NAV>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[232px_1fr]">
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed z-40 flex h-screen w-[232px] flex-col gap-6 bg-brand-solid p-4 text-[#EAF3F6] transition-transform md:static md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[9px] bg-gradient-to-br from-gold-500 to-gold-600 font-display text-[15px] font-bold text-[#3A2A08]">
            M
          </div>
          <div>
            <div className="font-display text-[16.5px] font-semibold text-white">Mpangi·PM</div>
            <span className="block text-[11px] uppercase tracking-wide text-[#9FC3CE]">
              Passation des marchés
            </span>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <div className="px-2.5 pb-1.5 pt-3.5 text-[10.5px] uppercase tracking-wider text-[#7FA4AE]">
                {group}
              </div>
              {items.map((item) => {
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-lg px-2.5 py-2 text-[13.6px] font-medium ${
                      active
                        ? "bg-gold-500 font-semibold text-[#3A2A08]"
                        : "text-[#C7DEE3] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-auto rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[#C7DEE3] hover:bg-white/10 hover:text-white"
        >
          Se déconnecter
        </button>
        <div className="px-2 text-[11.5px] text-[#6E97A1]">RDC · Kinshasa · v1.0 — MVP</div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3.5 border-b border-border bg-surface px-4 py-3 md:px-6">
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
          >
            ☰
          </button>

          <div className="ml-auto flex items-center gap-3">
            <div
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                online ? "bg-ok-100 text-ok-600" : "bg-warn-100 text-warn-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${online ? "bg-ok-600" : "bg-warn-600"}`}
              />
              {online ? "En ligne · synchronisé" : "Hors connexion · en attente de synchro"}
            </div>
            <div
              className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-brand-100 text-[12.5px] font-semibold text-brand-700"
              title={`${userName} — ${userRole}`}
            >
              {initials(userName)}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 md:px-6">{children}</main>
      </div>
    </div>
  );
}
