"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateContractStatus } from "@/app/actions/contracts";
import { STATUS_LABELS } from "@/lib/delays";
import type { ContractStatus } from "@/types/database";

export function StatusSelect({ contractId, status }: { contractId: string; status: ContractStatus }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setLoading(true);
    await updateContractStatus(contractId, e.target.value as ContractStatus);
    setLoading(false);
    router.refresh();
  }

  return (
    <select
      defaultValue={status}
      onChange={handleChange}
      disabled={loading}
      className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium disabled:opacity-60"
    >
      {Object.entries(STATUS_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
