"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setWinner } from "@/app/actions/contracts";

export function SetWinnerButton({ contractId, bidderId }: { contractId: string; bidderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    await setWinner(contractId, bidderId);
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="rounded-full border border-violet-600 px-2.5 py-0.5 text-[10.5px] font-semibold text-violet-600 hover:bg-violet-100 disabled:opacity-60"
    >
      {loading ? "…" : "Désigner gagnant"}
    </button>
  );
}
