import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { RetraitTransfert } from "./retrait-transfert";
import { SupprimerTransfert } from "./supprimer-transfert";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const statusLabels: Record<string, string> = {
  BROUILLON: "Brouillon",
  VALIDE: "Validé",
  EMIS: "Émis",
  DISPONIBLE: "Disponible",
  RETIRE: "Retiré",
  ANNULE: "Annulé",
  REMBOURSE: "Remboursé",
  LITIGE: "Litige",
};

export default async function TransfertDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission(PERMISSION_CODES.TRANSFERTS);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const baseWhere = { id, ...(session?.agencyId ? { agencyId: session.agencyId } : {}) };
  const where =
    session.role === "CAISSIER"
      ? { ...baseWhere, createdAt: { gte: todayStart }, agentId: session.id }
      : baseWhere;
  const transfert = await prisma.transfert.findFirst({
    where,
    include: {
      expediteur: true,
      beneficiaire: true,
      agency: true,
      agent: true,
    },
  });
  if (!transfert) notFound();

  const canWithdraw =
    (transfert.status === "EMIS" || transfert.status === "DISPONIBLE") &&
    ["CAISSIER", "SUPERVISEUR", "ADMIN"].includes(session?.role || "");

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-mono">{transfert.reference}</h1>
          <p className="text-muted-foreground">Transfert du {formatDate(transfert.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <Badge>{statusLabels[transfert.status] || transfert.status}</Badge>
          {canWithdraw && (
            <RetraitTransfert
              transfertId={transfert.id}
              reference={transfert.reference}
              secretCode={transfert.secretCode || ""}
              amount={transfert.amount}
              currency={transfert.currency}
            />
          )}
          {session?.role === "ADMIN" && (
            <SupprimerTransfert transfertId={transfert.id} reference={transfert.reference} />
          )}
          <Button variant="outline" asChild>
            <Link href="/transferts">Retour</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Expéditeur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{transfert.expediteur.firstName} {transfert.expediteur.lastName}</p>
            <p className="text-muted-foreground">{transfert.expediteur.phone}</p>
            <p className="text-sm">{transfert.expediteur.email || "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bénéficiaire</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-medium">{transfert.beneficiaire.firstName} {transfert.beneficiaire.lastName}</p>
            <p className="text-muted-foreground">{transfert.beneficiaire.phone}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Montant</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>Montant: <strong>{formatCurrency(transfert.amount, transfert.currency)}</strong></p>
          <p>Frais: {formatCurrency(transfert.fee, transfert.currency)}</p>
          <p>Total payé: {formatCurrency(transfert.totalPaid, transfert.currency)}</p>
          {transfert.withdrawnAt && (
            <>
              <p className="text-sm text-muted-foreground mt-2">Retiré le {formatDate(transfert.withdrawnAt)}</p>
              {transfert.withdrawCurrency && transfert.withdrawCurrency !== transfert.currency && (
                <div className="mt-2 p-3 rounded-lg bg-muted/50 text-sm">
                  <p><strong>Montant reçu par le bénéficiaire ({transfert.withdrawCurrency})</strong></p>
                  {transfert.withdrawAmount != null && (
                    <p>Montant reçu: {transfert.withdrawAmount.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} {transfert.withdrawCurrency}</p>
                  )}
                  {transfert.exchangeRateAtWithdrawal != null && (
                    <p>Taux utilisé: 1 {transfert.withdrawCurrency} = {transfert.exchangeRateAtWithdrawal.toLocaleString("fr-FR")} {transfert.currency}</p>
                  )}
                </div>
              )}
            </>
          )}
          {transfert.secretCode && (
            <p className="text-sm text-muted-foreground mt-2">
              Code secret: <span className="font-mono font-bold">{transfert.secretCode}</span>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
