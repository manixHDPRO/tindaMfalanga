import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { ParametresContent } from "./parametres-content";

export default async function ParametresPage() {
  const session = await requirePermission(PERMISSION_CODES.PARAMETRES);

  const canManage = session.role === "ADMIN" || session.role === "SUPERVISEUR";
  const canManageRights = session.role === "ADMIN";
  const canViewAudit = session.role === "ADMIN" || session.role === "AUDITEUR";
  const canManageNotifications = session.role === "ADMIN";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Paramètres du système</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configuration de la plateforme TindaMfanga
        </p>
      </div>
      <ParametresContent canManage={canManage} canManageRights={canManageRights} canViewAudit={canViewAudit} canManageNotifications={canManageNotifications} />
    </div>
  );
}
