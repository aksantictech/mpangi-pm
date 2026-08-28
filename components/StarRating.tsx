"use client";

/** Étoiles interactives (1 à 5) ou en lecture seule pour la note d'un fournisseur. */
export function StarRating({
  value,
  onChange,
  size = "sm",
}: {
  value: number | null;
  onChange?: (value: number | null) => void;
  size?: "sm" | "md";
}) {
  const stars = [1, 2, 3, 4, 5];
  const cls = size === "md" ? "text-lg" : "text-sm";
  const readOnly = !onChange;

  return (
    <div className={`flex items-center gap-0.5 ${cls}`}>
      {stars.map((s) => {
        const filled = value != null && s <= value;
        return (
          <button
            key={s}
            type="button"
            disabled={readOnly}
            onClick={() => onChange?.(value === s ? null : s)}
            title={readOnly ? undefined : `${s} étoile${s > 1 ? "s" : ""}`}
            className={`leading-none ${readOnly ? "cursor-default" : "cursor-pointer hover:scale-110"} ${
              filled ? "text-warn-600" : "text-border-strong"
            }`}
          >
            ★
          </button>
        );
      })}
      {value == null && readOnly && <span className="ml-1 text-[11px] text-text-faint">Non noté</span>}
    </div>
  );
}
