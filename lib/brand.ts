import fs from "node:fs";
import path from "node:path";

function findFile(candidates: string[]): string | null {
  for (const file of candidates) {
    if (fs.existsSync(path.join(process.cwd(), "public", "brand", file))) {
      return `/brand/${file}`;
    }
  }
  return null;
}

/**
 * Logo complet (repère + texte "Mpangi·PM"), pour les grands espaces —
 * écran de connexion. Déposez `public/brand/logo.svg` ou `logo.png` : il
 * remplace automatiquement le repère par défaut, sans autre changement.
 */
export function getLogoUrl(): string | null {
  return findFile(["logo.svg", "logo.png"]);
}

/**
 * Version recadrée, icône seule (sans le texte), pour les petits espaces —
 * sidebar, favicon-like. Déposez `public/brand/logo-icon.svg` ou
 * `logo-icon.png` ; à défaut, l'app retombe sur le logo complet, puis sur
 * le repère "M" animé si aucun fichier n'existe.
 */
export function getLogoIconUrl(): string | null {
  return findFile(["logo-icon.svg", "logo-icon.png"]) ?? getLogoUrl();
}
