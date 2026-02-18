import { prisma } from "./prisma";
import {
  PERMISSION_CODES,
  PERMISSIONS,
  ROLES,
  type PermissionCode,
  type Role,
} from "./permissions-constants";

export { PERMISSION_CODES, PERMISSIONS, ROLES };
export type { PermissionCode, Role };

/** Mapping par défaut : rôle → permissions (si la table RolePermission est vide) */
export const DEFAULT_ROLE_PERMISSIONS: Record<Role, PermissionCode[]> = {
  ADMIN: Object.values(PERMISSION_CODES),
  SUPERVISEUR: [
    PERMISSION_CODES.DASHBOARD,
    PERMISSION_CODES.CLIENTS,
    PERMISSION_CODES.TRANSFERTS,
    PERMISSION_CODES.COLIS,
    PERMISSION_CODES.CAISSE,
    PERMISSION_CODES.RAPPORTS,
    PERMISSION_CODES.NOTIFICATIONS,
    PERMISSION_CODES.PARAMETRES,
  ],
  CAISSIER: [
    PERMISSION_CODES.DASHBOARD,
    PERMISSION_CODES.CLIENTS,
    PERMISSION_CODES.TRANSFERTS,
    PERMISSION_CODES.COLIS,
    PERMISSION_CODES.CAISSE,
  ],
  COMPTABLE: [
    PERMISSION_CODES.DASHBOARD,
    PERMISSION_CODES.CLIENTS,
    PERMISSION_CODES.TRANSFERTS,
    PERMISSION_CODES.COLIS,
    PERMISSION_CODES.RAPPORTS,
    PERMISSION_CODES.PARAMETRES,
  ],
  AUDITEUR: [
    PERMISSION_CODES.DASHBOARD,
    PERMISSION_CODES.RAPPORTS,
    PERMISSION_CODES.PARAMETRES,
  ],
};

/** Récupère les codes de permission pour un rôle (DB ou fallback sur défaut) */
export async function getPermissionsForRole(role: string): Promise<string[]> {
  const rows = await prisma.rolePermission.findMany({
    where: { role },
    select: { permissionCode: true },
  });
  if (rows.length > 0) {
    return rows.map((r) => r.permissionCode);
  }
  return DEFAULT_ROLE_PERMISSIONS[role as Role] ?? [];
}

/** Vérifie si un rôle peut accéder à une permission */
export async function hasPermission(role: string, permissionCode: string): Promise<boolean> {
  const permissions = await getPermissionsForRole(role);
  return permissions.includes(permissionCode);
}

/** Vérifie la permission et redirige si refusé. Retourne la session si OK. */
export async function requirePermission(permissionCode: string) {
  const { getSession } = await import("./auth");
  const { redirect } = await import("next/navigation");
  const session = await getSession();
  if (!session) redirect("/login");
  const permitted = await hasPermission(session.role, permissionCode);
  if (!permitted) redirect("/dashboard");
  return session;
}
