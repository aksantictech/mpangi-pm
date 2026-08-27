import { getLogoUrl } from "@/lib/brand";
import { LoginForm } from "@/components/LoginForm";

// Lit le système de fichiers à chaque requête (présence du logo) : la page
// ne doit pas être pré-rendue statiquement au build, sous peine de figer une
// version obsolète si le logo est ajouté/retiré après coup.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <LoginForm logoUrl={getLogoUrl()} />;
}
