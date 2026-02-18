import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { CaisseSection } from "./caisse-section";

export default async function CaissePage() {
  const session = await requirePermission(PERMISSION_CODES.CAISSE);
  const baseWhere = session?.agencyId ? { agencyId: session.agencyId } : {};
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const isCaissier = session.role === "CAISSIER";
  const where = isCaissier ? { ...baseWhere, userId: session.id } : baseWhere;

  const cashBoxes = await prisma.cashBox.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      agency: true,
      movements: isCaissier
        ? { where: { createdAt: { gte: todayStart } }, orderBy: { createdAt: "desc" }, take: 50 }
        : { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Caisse</h1>
        <p className="text-muted-foreground">
          {isCaissier ? "Votre caisse • Mouvements du jour" : "Gestion des caisses et mouvements"}
        </p>
      </div>
      <CaisseSection
        cashBoxes={cashBoxes}
        userId={session?.id || ""}
        agencyId={session?.agencyId || ""}
        canOpenClose={session?.role === "ADMIN" || session?.role === "SUPERVISEUR"}
      />
    </div>
  );
}
