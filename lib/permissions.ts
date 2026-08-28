// Constantes partagées client/serveur. Ne PAS déplacer dans un fichier
// "use server" : un tel module ne peut exporter que des fonctions async —
// une constante comme ce tableau y devient invisible côté client
// ("PERMISSION_KEYS.map is not a function").
export const PERMISSION_KEYS = ["contracts_write", "org_write", "types_write", "view_audit"] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];
