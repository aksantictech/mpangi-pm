/** Traduit les erreurs Postgres/Supabase les plus courantes en messages clairs. */
export function friendlyErrorMessage(message: string): string {
  if (message.includes("row-level security")) {
    return "Votre rôle ne permet pas cette action. Contactez un administrateur si vous pensez que c'est une erreur.";
  }
  if (message.includes("duplicate key")) {
    return "Cette valeur existe déjà (code ou nom en double).";
  }
  if (message.includes("violates foreign key")) {
    return "Une information liée (responsable, service…) est introuvable ou a été supprimée.";
  }
  if (message.includes("violates check constraint")) {
    return "Certaines valeurs saisies ne respectent pas les règles métier (montants, dates…).";
  }
  return message;
}
