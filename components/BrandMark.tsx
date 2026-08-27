"use client";

/**
 * Repère de marque animé. Si `logoUrl` est fourni (déposé par l'équipe dans
 * public/brand/logo.svg ou .png — voir lib/brand.ts), l'image réelle est
 * utilisée avec un halo bleu/violet en mouvement derrière elle. Sinon, un
 * repère "M" par défaut, avec un léger reflet animé, sert de solution
 * transitoire.
 */
export function BrandMark({ logoUrl, size = 34 }: { logoUrl?: string | null; size?: number }) {
  if (logoUrl) {
    return (
      <div
        className="brandmark-glow relative flex-none overflow-hidden rounded-[9px]"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="Mpangi·PM" className="relative z-10 h-full w-full object-contain" />
        <style jsx>{`
          .brandmark-glow::before {
            content: "";
            position: absolute;
            inset: -60%;
            background: conic-gradient(from 0deg, transparent, var(--violet-500), var(--brand-600), transparent 45%);
            animation: brandmark-spin 5s linear infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .brandmark-glow::before {
              animation: none;
            }
          }
          @keyframes brandmark-spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      className="brandmark-sheen relative flex flex-none items-center justify-center overflow-hidden rounded-[9px] bg-gradient-to-br from-brand-600 to-violet-600 font-display font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.44 }}
    >
      M
      <style jsx>{`
        .brandmark-sheen::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(115deg, transparent 20%, rgba(255, 255, 255, 0.55) 42%, transparent 60%);
          transform: translateX(-120%);
          animation: brandmark-sheen 3.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .brandmark-sheen::after {
            animation: none;
            display: none;
          }
        }
        @keyframes brandmark-sheen {
          0%,
          15% {
            transform: translateX(-120%);
          }
          55%,
          100% {
            transform: translateX(120%);
          }
        }
      `}</style>
    </div>
  );
}
