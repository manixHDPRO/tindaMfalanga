import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

const typeLabels: Record<string, string> = {
  TRANSFERT_CREE: "Transfert créé",
  TRANSFERT_CREE_BENEFICIAIRE: "Transfert créé (bénéficiaire)",
  TRANSFERT_DISPONIBLE: "Transfert disponible",
  TRANSFERT_RETIRE: "Transfert retiré",
  TRANSFERT_RETIRE_EXPEDITEUR: "Transfert retiré (expéditeur)",
  TRANSFERT_ANNULE: "Transfert annulé",
  COLIS_ENREGISTRE: "Colis enregistré",
  COLIS_ENREGISTRE_DESTINATAIRE: "Colis enregistré (destinataire)",
  COLIS_ARRIVE: "Colis arrivé",
  COLIS_RETIRE_EXPEDITEUR: "Colis retiré (expéditeur)",
  COLIS_RAPPEL: "Rappel colis",
  INCIDENT: "Incident",
};

const statusVariants: Record<string, "default" | "secondary" | "success" | "destructive"> = {
  EN_ATTENTE: "secondary",
  ENVOYE: "default",
  LIVRE: "success",
  ECHOUE: "destructive",
};

export default async function NotificationsPage() {
  const session = await requirePermission(PERMISSION_CODES.NOTIFICATIONS);
  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Notifications</h1>
        <p className="text-muted-foreground">Historique des SMS et WhatsApp envoyés</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Dernières notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {notifications.length === 0 ? (
              <p className="text-muted-foreground">Aucune notification</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 py-3 border-b last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{typeLabels[n.type] || n.type}</p>
                    <p className="text-sm text-muted-foreground truncate">{n.recipient}</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{n.content}</p>
                    {n.errorMessage && (
                      <p className="text-xs text-destructive mt-1" title={n.errorMessage}>
                        Erreur: {n.errorMessage}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={statusVariants[n.status] || "secondary"} className="text-xs">
                      {n.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(n.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
