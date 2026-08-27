"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markNotificationRead } from "@/app/actions/org";

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await markNotificationRead(notificationId);
        setLoading(false);
        router.refresh();
      }}
      className="flex-none text-xs font-semibold text-brand-600 disabled:opacity-60"
    >
      {loading ? "…" : "Marquer lu"}
    </button>
  );
}
