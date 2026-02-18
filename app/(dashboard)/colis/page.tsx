import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { ColisTable } from "./colis-table";
import { NouveauColisModal } from "./nouveau-colis-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Truck, Package, PackageCheck, CalendarCheck } from "lucide-react";

export default async function ColisPage() {
  const session = await requirePermission(PERMISSION_CODES.COLIS);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const isCaissier = session.role === "CAISSIER";
  const baseWhere = session?.agencyId ? { agencyId: session.agencyId } : {};
  const where = isCaissier
    ? { ...baseWhere, createdAt: { gte: todayStart }, agentId: session.id }
    : baseWhere;

  const [colisList, enTransit, arrives, prets, aujourdhui] = await Promise.all([
    prisma.colis.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        trackingCode: true,
        weight: true,
        fee: true,
        status: true,
        expediteur: { select: { firstName: true, lastName: true } },
        destinataire: { select: { firstName: true, lastName: true, phone: true } },
        agency: { select: { name: true } },
      },
    }),
    isCaissier ? Promise.resolve(0) : prisma.colis.count({ where: { ...baseWhere, status: { in: ["ENREGISTRE", "EN_TRANSIT"] } } }),
    isCaissier ? Promise.resolve(0) : prisma.colis.count({ where: { ...baseWhere, status: "ARRIVE" } }),
    isCaissier ? Promise.resolve(0) : prisma.colis.count({ where: { ...baseWhere, status: "PRET_A_RETIRER" } }),
    isCaissier ? Promise.resolve(0) : prisma.colis.count({ where: { ...baseWhere, createdAt: { gte: todayStart } } }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Suivi des Colis</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isCaissier
              ? "Expéditions du jour uniquement."
              : "Logistique et expédition de colis nationaux et internationaux."}
          </p>
        </div>
        <NouveauColisModal defaultAgencyId={session?.agencyId || undefined}>
          <Button className="shrink-0 flex items-center gap-2">
            <Truck className="h-4 w-4" />
            Nouvelle Expédition
          </Button>
        </NouveauColisModal>
      </div>

      {!isCaissier && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                <Truck className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">EN TRANSIT</p>
                <p className="text-lg font-bold">{enTransit}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100">
                <Package className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">ARRIVÉS</p>
                <p className="text-lg font-bold">{arrives}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
                <PackageCheck className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">PRÊTS</p>
                <p className="text-lg font-bold">{prets}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                <CalendarCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">AUJOURD&apos;HUI</p>
                <p className="text-lg font-bold">{aujourdhui}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ColisTable colis={colisList} />
    </div>
  );
}
