"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ProfileMenu } from "@/components/ProfileMenu";
import { NotificationBell } from "@/components/NotificationBell";
import { HexBackground } from "@/components/HexBackground";
import { RealtimeRefresher } from "@/components/RealtimeRefresher";

const NAV = [
  { href: "/dashboard", label: "Tableau de bord", group: "Pilotage", icon: "dashboard", roles: null },
  { href: "/contracts", label: "Marchés", group: "Pilotage", icon: "contracts", roles: null },
  { href: "/reports", label: "Rapport global", group: "Pilotage", icon: "report", roles: ["admin", "direction"] },
  { href: "/notifications", label: "Notifications", group: "Organisation", icon: "bell", roles: null },
  { href: "/responsibles", label: "Responsables & services", group: "Organisation", icon: "people", roles: null },
  { href: "/admin", label: "Administration", group: "Organisation", icon: "admin", roles: ["admin"] },
] as const;

type IconName = (typeof NAV)[number]["icon"];

// 4 raccourcis les plus utilisés + "Plus" (ouvre le menu complet) — le
// nombre de mots suffit pour une barre mobile lisible sans surcharge.
const MOBILE_TABS = [
  { href: "/dashboard", label: "Accueil", icon: "dashboard" as const },
  { href: "/contracts", label: "Marchés", icon: "contracts" as const },
  { href: "/notifications", label: "Alertes", icon: "bell" as const },
  { href: "/responsibles", label: "Équipe", icon: "people" as const },
];

function NavIcon({ name, className }: { name: IconName; className?: string }) {
  const props = { width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", className };
  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="2.5" y="10.5" width="4" height="7" rx="1" fill="currentColor" />
          <rect x="8" y="6" width="4" height="11.5" rx="1" fill="currentColor" />
          <rect x="13.5" y="2.5" width="4" height="15" rx="1" fill="currentColor" />
        </svg>
      );
    case "contracts":
      return (
        <svg {...props}>
          <rect x="3" y="2.5" width="14" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M6.5 7h7M6.5 10.5h7M6.5 14h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path
            d="M10 2.5c-2.3 0-4 1.9-4 4.2v2.2c0 .8-.3 1.5-.7 2.1l-1 1.2c-.5.6-.1 1.6.6 1.6h10.2c.7 0 1.1-1 .6-1.6l-1-1.2c-.4-.6-.7-1.3-.7-2.1V6.7c0-2.3-1.7-4.2-4-4.2Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M8 15.8a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "people":
      return (
        <svg {...props}>
          <circle cx="10" cy="6.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.2 17.5c0-3.5 3-5.7 6.8-5.7s6.8 2.2 6.8 5.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "admin":
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M10 2.3v2M10 15.7v2M17.7 10h-2M4.3 10h-2M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4M15.3 15.3l-1.4-1.4M6.1 6.1 4.7 4.7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "report":
      return (
        <svg {...props}>
          <path d="M4 2.5h9l3 3v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7 13v-2.5M10 13V8M13 13v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function AppShell({
  children,
  userName,
  userRole,
  avatarUrl,
  logoUrl,
}: {
  children: React.ReactNode;
  userName: string;
  userRole: string;
  avatarUrl: string | null;
  logoUrl: string | null;
}) {
  const pathname = usePathname();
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

  const visibleNav = NAV.filter((item) => !item.roles || (item.roles as readonly string[]).includes(userRole));
  const grouped = visibleNav.reduce<Record<string, (typeof NAV)[number][]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  const firstName = userName.split(" ")[0];

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <RealtimeRefresher />
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed z-40 flex h-screen w-[240px] flex-col gap-6 bg-sidebar p-4 transition-transform md:static md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-2 py-1">
          <BrandMark logoUrl={logoUrl} />
          <div>
            <div className="font-display text-[16.5px] font-semibold text-white">Mpangi·PM</div>
            <span className="block text-[11px] uppercase tracking-wide text-[#8CA1E0]">
              Passation des marchés
            </span>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {Object.entries(grouped).map(([group, items]) => (
            <div key={group}>
              <div className="px-2.5 pb-1.5 pt-3.5 text-[10.5px] uppercase tracking-wider text-[#6E7EB8]">
                {group}
              </div>
              {items.map((item) => {
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.6px] font-medium ${
                      active
                        ? "bg-brand-solid font-semibold text-white shadow-sm"
                        : "text-[#B7C2EA] hover:bg-sidebar-2 hover:text-white"
                    }`}
                  >
                    <NavIcon name={item.icon} className="flex-none opacity-90" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="px-2 text-[11.5px] text-[#5C6CA0]">RDC · Kinshasa · v1.0 — MVP</div>
      </aside>

      <div className="relative flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3.5 border-b border-border bg-surface px-4 py-3 md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <BrandMark logoUrl={logoUrl} size={28} />
            <span className="font-display text-[15px] font-semibold">Mpangi·PM</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div
              className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium sm:flex ${
                online ? "bg-ok-100 text-ok-600" : "bg-warn-100 text-warn-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${online ? "bg-ok-600" : "bg-warn-600"}`}
              />
              {online ? "En ligne · synchronisé" : "Hors connexion · en attente de synchro"}
            </div>
            <NotificationBell />
            <span className="hidden text-sm font-semibold sm:inline">
              Bienvenue, <span className="text-brand-700">{firstName}</span>
            </span>
            <ProfileMenu userName={userName} userRole={userRole} avatarUrl={avatarUrl} />
          </div>
        </header>

        <div className="relative flex-1 overflow-hidden">
          <HexBackground variant="subtle" />
          <main className="relative px-4 py-5 pb-24 md:px-6 md:pb-5">{children}</main>
        </div>

        <nav
          className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
          aria-label="Navigation principale"
        >
          {MOBILE_TABS.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium ${
                  active ? "text-brand-600" : "text-text-faint"
                }`}
              >
                <NavIcon name={item.icon} className={active ? "text-brand-600" : "text-text-faint"} />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium text-text-faint"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="4.5" cy="10" r="1.6" fill="currentColor" />
              <circle cx="10" cy="10" r="1.6" fill="currentColor" />
              <circle cx="15.5" cy="10" r="1.6" fill="currentColor" />
            </svg>
            Plus
          </button>
        </nav>
      </div>
    </div>
  );
}
