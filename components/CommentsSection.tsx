"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addComment } from "@/app/actions/contracts";
import { formatDate } from "@/lib/format";
import type { ContractComment } from "@/types/database";

export function CommentsSection({
  contractId,
  comments,
}: {
  contractId: string;
  comments: (ContractComment & { profiles: { full_name: string } | null })[];
}) {
  const router = useRouter();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = textRef.current?.value ?? "";
    setLoading(true);
    setError(null);
    const result = await addComment(contractId, message);
    setLoading(false);
    if (result.error) return setError(result.error);
    if (textRef.current) textRef.current.value = "";
    router.refresh();
  }

  return (
    <div className="rounded-md border border-border bg-surface shadow-card">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-[14.5px] font-semibold">Commentaires</h3>
      </div>
      <div className="flex flex-col gap-3 p-4">
        {comments.map((c) => (
          <div key={c.id} className="flex gap-2.5 border-b border-dashed border-border pb-3 last:border-0">
            <div className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-brand-100 text-[10.5px] font-semibold text-brand-700">
              {(c.profiles?.full_name ?? "?").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="text-[12.5px] font-semibold">{c.profiles?.full_name ?? "Utilisateur"}</span>
                <span className="text-[11px] text-text-faint">{formatDate(c.created_at)}</span>
              </div>
              <p className="mt-0.5 whitespace-pre-wrap text-sm text-text-muted">{c.message}</p>
            </div>
          </div>
        ))}
        {comments.length === 0 && <p className="text-sm text-text-faint">Aucun commentaire pour le moment.</p>}

        <form onSubmit={handleSubmit} className="no-print flex flex-col gap-2">
          <textarea
            ref={textRef}
            rows={2}
            placeholder="Ajouter un commentaire…"
            className="rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600"
          />
          <div className="flex items-center justify-between">
            {error && <span className="text-xs text-crit-600">{error}</span>}
            <button
              type="submit"
              disabled={loading}
              className="ml-auto rounded-lg bg-brand-solid px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
            >
              {loading ? "Envoi…" : "Publier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
