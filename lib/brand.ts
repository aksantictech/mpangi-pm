import fs from "node:fs";
import path from "node:path";

/**
 * Cherche un logo déposé par l'équipe dans public/brand/ (logo.svg ou
 * logo.png). Tant qu'aucun fichier n'est présent, l'app affiche le repère
 * de marque animé par défaut (voir components/BrandMark.tsx) — déposez le
 * fichier et il apparaît automatiquement, partout, sans autre changement.
 */
export function getLogoUrl(): string | null {
  const candidates = ["logo.svg", "logo.png"];
  for (const file of candidates) {
    if (fs.existsSync(path.join(process.cwd(), "public", "brand", file))) {
      return `/brand/${file}`;
    }
  }
  return null;
}
