/** Codes des permissions (accès aux menus / fonctionnalités) - partagé client/serveur */
export const PERMISSION_CODES = {
  DASHBOARD: "VIEW_DASHBOARD",
  CLIENTS: "VIEW_CLIENTS",
  TRANSFERTS: "VIEW_TRANSFERTS",
  COLIS: "VIEW_COLIS",
  CAISSE: "VIEW_CAISSE",
  RAPPORTS: "VIEW_RAPPORTS",
  NOTIFICATIONS: "VIEW_NOTIFICATIONS",
  PARAMETRES: "VIEW_PARAMETRES",
} as const;

export type PermissionCode = (typeof PERMISSION_CODES)[keyof typeof PERMISSION_CODES];

/** Définition de chaque permission (label pour l'interface, href pour le menu) */
export const PERMISSIONS: Record<string, { label: string; href: string }> = {
  [PERMISSION_CODES.DASHBOARD]: { label: "Tableau de bord", href: "/dashboard" },
  [PERMISSION_CODES.CLIENTS]: { label: "Clients", href: "/clients" },
  [PERMISSION_CODES.TRANSFERTS]: { label: "Transferts", href: "/transferts" },
  [PERMISSION_CODES.COLIS]: { label: "Colis", href: "/colis" },
  [PERMISSION_CODES.CAISSE]: { label: "Caisse", href: "/caisse" },
  [PERMISSION_CODES.RAPPORTS]: { label: "Rapports", href: "/rapports" },
  [PERMISSION_CODES.NOTIFICATIONS]: { label: "Notifications", href: "/notifications" },
  [PERMISSION_CODES.PARAMETRES]: { label: "Paramètres", href: "/parametres" },
};

export const ROLES = ["ADMIN", "SUPERVISEUR", "CAISSIER", "COMPTABLE", "AUDITEUR"] as const;
export type Role = (typeof ROLES)[number];
