"use client";

export function PrintButton({ label = "Imprimer la situation" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="no-print flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold hover:bg-surface-2"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M4.5 6V2.5h7V6" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <rect x="2" y="6" width="12" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="4.5" y="9.5" width="7" height="4" fill="currentColor" />
      </svg>
      {label}
    </button>
  );
}
