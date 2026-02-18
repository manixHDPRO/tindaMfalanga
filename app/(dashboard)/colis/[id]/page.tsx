import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { UpdateColisStatus } from "./update-status";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const statusLabels: Record<string, string> = {
  ENREGISTRE: "Enregistré",
  EN_TRANSIT: "En transit",
  ARRIVE: "Arrivé",
  PRET_A_RETIRER: "Prêt à retirer",
  RETIRE: "Retiré",
  INCIDENT: "Incident",
};

export default async function ColisDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission(PERMISSION_CODES.COLIS);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const baseWhere = { id, ...(session?.agencyId ? { agencyId: session.agencyId } : {}) };
  const where =
    session.role === "CAISSIER"
      ? { ...baseWhere, createdAt: { gte: todayStart }, agentId: session.id }
      : baseWhere;
  const colis = await prisma.colis.findFirst({
    where,
    include: {
      expediteur: true,
      destinataire: true,
      agency: true,
      agent: true,
    },
  });
  if (!colis) notFound();

  const canUpdate = !["RETIRE", "INCIDENT"].includes(colis.status);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-mono">{colis.trackingCode}</h1>
          <p className="text-muted-foreground">Colis enregistré le {formatDate(colis.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <Badge>{statusLabels[colis.status] || colis.status}</Badge>
          {canUpdate && <UpdateColisStatus colisId={colis.id} currentStatus={colis.status} />}
          <Button variant="outline" asChild>
            <Link href="/colis">Retour</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Expéditeur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{colis.expediteur.firstName} {colis.expediteur.lastName}</p>
            <p className="text-muted-foreground">{colis.expediteur.phone}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Destinataire</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{colis.destinataire.firstName} {colis.destinataire.lastName}</p>
            <p className="text-muted-foreground">{colis.destinataire.phone}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détails</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>Poids: <strong>{colis.weight} kg</strong></p>
          <p>Frais: {formatCurrency(colis.fee)}</p>
          {colis.nature && <p>Nature: {colis.nature}</p>}
          {colis.declaredValue && <p>Valeur déclarée: {formatCurrency(colis.declaredValue)}</p>}
          {colis.arrivedAt && <p className="text-sm text-muted-foreground">Arrivé le {formatDate(colis.arrivedAt)}</p>}
          {colis.withdrawnAt && <p className="text-sm text-muted-foreground">Retiré le {formatDate(colis.withdrawnAt)}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
