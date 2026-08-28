"use client";

/**
 * Fond décoratif en hexagones bleu/violet, inspiré de l'identité visuelle du
 * logo Mpangi·PM. Purement décoratif (pointer-events-none), en CSS/SVG pur —
 * aucune image externe. `variant="vivid"` pour les écrans d'accueil (connexion),
 * `variant="subtle"` pour un arrière-plan discret derrière le contenu applicatif.
 */

type Hex = { top: string; left: string; size: number; fill: string; opacity: number; rotate?: number; outline?: boolean };

const HEXES_VIVID: Hex[] = [
  { top: "-6%", left: "2%", size: 130, fill: "var(--brand-600)", opacity: 0.16 },
  { top: "4%", left: "16%", size: 90, fill: "var(--violet-500)", opacity: 0.16 },
  { top: "18%", left: "1%", size: 70, fill: "var(--brand-600)", opacity: 0.12 },
  { top: "2%", left: "31%", size: 34, fill: "var(--violet-500)", opacity: 0.22 },
  { top: "10%", left: "26%", size: 60, fill: "var(--brand-600)", opacity: 0, outline: true },

  { top: "-8%", left: "82%", size: 150, fill: "var(--brand-600)", opacity: 0.15 },
  { top: "6%", left: "94%", size: 80, fill: "var(--violet-500)", opacity: 0.18 },
  { top: "22%", left: "88%", size: 46, fill: "var(--brand-600)", opacity: 0.14 },
  { top: "1%", left: "72%", size: 40, fill: "var(--brand-600)", opacity: 0, outline: true },

  { top: "68%", left: "-4%", size: 120, fill: "var(--brand-600)", opacity: 0.15 },
  { top: "84%", left: "8%", size: 90, fill: "var(--violet-500)", opacity: 0.17 },
  { top: "88%", left: "22%", size: 50, fill: "var(--brand-600)", opacity: 0.12 },
  { top: "66%", left: "16%", size: 30, fill: "var(--violet-500)", opacity: 0, outline: true },

  { top: "70%", left: "88%", size: 110, fill: "var(--violet-500)", opacity: 0.15 },
  { top: "86%", left: "76%", size: 70, fill: "var(--brand-600)", opacity: 0.14 },
  { top: "92%", left: "92%", size: 46, fill: "var(--brand-600)", opacity: 0.12 },
];

const HEXES_SUBTLE: Hex[] = HEXES_VIVID.map((h) => ({ ...h, opacity: h.opacity * 0.35 }));

function HexShape({ h }: { h: Hex }) {
  return (
    <div
      className="absolute"
      style={{
        top: h.top,
        left: h.left,
        width: h.size,
        height: h.size * 0.87,
        transform: `rotate(${h.rotate ?? 0}deg)`,
        clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
        background: h.outline ? "none" : h.fill,
        border: h.outline ? `1.5px solid ${h.fill}` : "none",
        opacity: h.outline ? 0.18 : h.opacity,
      }}
    />
  );
}

export function HexBackground({ variant = "vivid" }: { variant?: "vivid" | "subtle" }) {
  const hexes = variant === "vivid" ? HEXES_VIVID : HEXES_SUBTLE;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {variant === "vivid" ? (
        <div
          className="absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, var(--brand-50) 0%, transparent 70%)", opacity: 0.9 }}
        />
      ) : (
        // Ancré en haut, taille fixe : reste discret quelle que soit la
        // longueur de la page (au lieu de se centrer sur tout le contenu
        // défilable, ce qui le faisait parfois réapparaître au milieu du texte).
        <div
          className="absolute left-1/2 top-0 h-[420px] w-[600px] max-w-[140%] -translate-x-1/2 -translate-y-1/3 rounded-full"
          style={{ background: "radial-gradient(circle, var(--brand-50) 0%, transparent 70%)", opacity: 0.35 }}
        />
      )}
      {hexes.map((h, i) => (
        <HexShape key={i} h={h} />
      ))}
    </div>
  );
}
