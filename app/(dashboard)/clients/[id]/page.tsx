import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission(PERMISSION_CODES.CLIENTS);
  const client = await prisma.client.findFirst({
    where: { id, ...(session?.agencyId ? { agencyId: session.agencyId } : {}) },
  });
  if (!client) notFound();

  const transferts = await prisma.transfert.count({
    where: {
      OR: [{ expediteurId: id }, { beneficiaireId: id }],
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">
            {client.firstName} {client.lastName}
          </h1>
          <p className="text-muted-foreground">{client.phone}</p>
        </div>
        <Button asChild>
          <Link href="/transferts/nouveau">Nouveau transfert</Link>
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><span className="text-muted-foreground">Email:</span> {client.email || "—"}</p>
            <p><span className="text-muted-foreground">Pièce:</span> {client.idType} - {client.idNumber}</p>
            <p><span className="text-muted-foreground">Adresse:</span> {client.address || "—"}</p>
            <p><span className="text-muted-foreground">Ville:</span> {client.city || "—"}</p>
            <p><span className="text-muted-foreground">Statut:</span>{" "}
              {client.isBlocked ? <Badge variant="destructive">Bloqué</Badge> : client.isVerified ? <Badge variant="success">Vérifié</Badge> : <Badge variant="secondary">En attente</Badge>}
            </p>
            <p className="text-sm text-muted-foreground">Créé le {formatDate(client.createdAt)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Activité</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{transferts} transferts</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
