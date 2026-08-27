import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { MarkReadButton } from "@/components/MarkReadButton";
import { formatDate } from "@/lib/format";
import type { NotificationRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user?.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = (notifications ?? []) as NotificationRow[];
  const unread = rows.filter((n) => !n.read).length;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-xl font-semibold">Notifications</h1>
        <p className="text-sm text-text-muted">
          {unread > 0 ? `${unread} non lue(s)` : "Tout est à jour"} · alertes générées par le moteur de délais
        </p>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        {rows.map((n) => (
          <div
            key={n.id}
            className={`flex items-center gap-3 border-b border-border px-4 py-3 last:border-0 ${
              n.read ? "" : "bg-brand-50"
            }`}
          >
            <div className={`h-2 w-2 flex-none rounded-full ${n.read ? "bg-border-strong" : "bg-crit-600"}`} />
            <div className="min-w-0 flex-1">
              {n.contract_id ? (
                <Link href={`/contracts/${n.contract_id}`} className="text-sm font-medium hover:text-brand-600">
                  {n.message}
                </Link>
              ) : (
                <span className="text-sm font-medium">{n.message}</span>
              )}
              <div className="text-[11.5px] text-text-faint">{formatDate(n.created_at)}</div>
            </div>
            {!n.read && <MarkReadButton notificationId={n.id} />}
          </div>
        ))}
        {rows.length === 0 && <p className="px-4 py-8 text-center text-text-faint">Aucune notification pour le moment.</p>}
      </div>
    </div>
  );
}
