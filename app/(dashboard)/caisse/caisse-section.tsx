"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { OuvrirCaisse } from "./ouvrir-caisse";
import { MouvementCaisse } from "./mouvement-caisse";
import { FermerCaisse } from "./fermer-caisse";
import type { CashBox, User, Agency } from "@prisma/client";
import type { CashMovement } from "@prisma/client";

type CashBoxWithRelations = CashBox & {
  user: User;
  agency: Agency;
  movements: CashMovement[];
};

export function CaisseSection({
  cashBoxes,
  userId,
  agencyId,
  canOpenClose,
}: {
  cashBoxes: CashBoxWithRelations[];
  userId: string;
  agencyId: string;
  canOpenClose?: boolean;
}) {
  const router = useRouter();
  const setRefresh = () => router.refresh();
  const openBox = cashBoxes.find((c) => c.status === "OUVERTE");

  return (
    <div className="space-y-6">
      {openBox ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap justify-between items-start gap-4">
              <div>
                <CardTitle>Caisse ouverte</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {openBox.user.name} • {openBox.agency.name} • Ouverte le {formatDate(openBox.openedAt!)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Fonds d&apos;ouverture : {formatCurrency(openBox.openAmount)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success" className="text-lg px-4 py-1">
                  Solde : {formatCurrency(openBox.currentAmount)}
                </Badge>
                {canOpenClose && (
                  <FermerCaisse
                    cashBoxId={openBox.id}
                    code={openBox.code}
                    currentAmount={openBox.currentAmount}
                    onSuccess={setRefresh}
                  />
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <MouvementCaisse cashBoxId={openBox.id} onSuccess={setRefresh} />
            {openBox.movements.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Mouvements de la journée</h4>
                <div className="rounded-lg border max-h-48 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-3 py-2 text-left">Heure</th>
                        <th className="px-3 py-2 text-left">Type</th>
                        <th className="px-3 py-2 text-left">Motif</th>
                        <th className="px-3 py-2 text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openBox.movements.map((m) => (
                        <tr key={m.id} className="border-b last:border-0">
                          <td className="px-3 py-2 whitespace-nowrap">
                            {new Date(m.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className="px-3 py-2">{m.type}</td>
                          <td className="px-3 py-2 truncate max-w-[200px]" title={m.reason}>
                            {m.reason}
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-medium ${
                              ["ENTREE", "ALIMENTATION", "TRANSFERT_ENVOI", "COLIS"].includes(m.type)
                                ? "text-emerald-600"
                                : "text-red-600"
                            }`}
                          >
                            {["ENTREE", "ALIMENTATION", "TRANSFERT_ENVOI", "COLIS"].includes(m.type) ? "+" : "-"}
                            {formatCurrency(m.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : canOpenClose ? (
        <OuvrirCaisse userId={userId} agencyId={agencyId} onSuccess={setRefresh} />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              Aucune caisse ouverte. Prière de contacter l&apos;Admin ou le Superviseur pour ouvrir la caisse.
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historique des caisses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {cashBoxes.length === 0 ? (
              <p className="text-muted-foreground">Aucune caisse</p>
            ) : (
              cashBoxes.map((c) => (
                <div
                  key={c.id}
                  className="flex justify-between items-center py-3 border-b last:border-0"
                >
                  <div>
                    <p className="font-medium">{c.code}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.user.name} • Ouverte le {formatDate(c.openedAt || c.createdAt)}
                      {c.closedAt && ` • Fermée le ${formatDate(c.closedAt)}`}
                    </p>
                    {c.status === "FERMEE" && c.discrepancyAmount != null && c.discrepancyAmount !== 0 && (
                      <p className="text-xs text-amber-600 mt-0.5">
                        Écart à la clôture : {c.discrepancyAmount > 0 ? "+" : ""}
                        {formatCurrency(c.discrepancyAmount)}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <Badge variant={c.status === "OUVERTE" ? "success" : "secondary"}>
                      {c.status}
                    </Badge>
                    <p className="text-sm font-medium">
                      {c.status === "OUVERTE"
                        ? formatCurrency(c.currentAmount)
                        : c.closedAmount != null
                          ? `${formatCurrency(c.closedAmount)} (compté)`
                          : formatCurrency(c.currentAmount)}
                    </p>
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
