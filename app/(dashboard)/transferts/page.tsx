import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { TransfertsTable } from "./transferts-table";
import { NouveauTransfertModal } from "./nouveau-transfert-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, CheckCircle, XCircle } from "lucide-react";

export default async function TransfertsPage() {
  const session = await requirePermission(PERMISSION_CODES.TRANSFERTS);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const isCaissier = session.role === "CAISSIER";
  const baseWhere = session?.agencyId ? { agencyId: session.agencyId } : {};
  const where = isCaissier
    ? { ...baseWhere, createdAt: { gte: todayStart }, agentId: session.id }
    : baseWhere;

  const [transferts, enAttente, retiresToday, annules] = await Promise.all([
    prisma.transfert.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        reference: true,
        amount: true,
        currency: true,
        status: true,
        expediteur: { select: { firstName: true, lastName: true, phone: true } },
        beneficiaire: { select: { firstName: true, lastName: true, phone: true } },
      },
    }),
    isCaissier
      ? Promise.resolve(0)
      : prisma.transfert.count({
          where: {
            ...baseWhere,
            status: { in: ["BROUILLON", "VALIDE", "EMIS", "DISPONIBLE"] },
          },
        }),
    isCaissier
      ? Promise.resolve(0)
      : prisma.transfert.count({
          where: {
            ...baseWhere,
            status: "RETIRE",
            withdrawnAt: { gte: todayStart },
          },
        }),
    isCaissier
      ? Promise.resolve(0)
      : prisma.transfert.count({
          where: { ...baseWhere, status: "ANNULE" },
        }),
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Gestion des Transferts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isCaissier
              ? "Transactions du jour uniquement."
              : "Envoyez et gérez les fonds de vos clients en toute sécurité."}
          </p>
        </div>
        <NouveauTransfertModal defaultAgencyId={session?.agencyId || undefined}>
          <Button className="shrink-0 flex items-center gap-2">
            <span className="text-lg leading-none">+</span>
            Nouveau Transfert
          </Button>
        </NouveauTransfertModal>
      </div>

      {!isCaissier && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">En Attente</p>
                <p className="text-lg font-bold">{enAttente} Transferts</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Retirés (Aujourd&apos;hui)</p>
                <p className="text-lg font-bold">{retiresToday} Transferts</p>
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                <XCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Annulés</p>
                <p className="text-lg font-bold">{annules} Transferts</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <TransfertsTable transferts={transferts} isAdmin={session?.role === "ADMIN"} />
    </div>
  );
}
