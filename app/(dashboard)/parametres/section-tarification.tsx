"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

type Tariff = {
  id: string;
  type: string;
  minAmount: number | null;
  maxAmount: number | null;
  minWeight: number | null;
  maxWeight: number | null;
  rate: number;
  fixedFee: number | null;
  currency: string;
  isActive: boolean;
  agency: { name: string };
};

export function SectionTarification({ canManage }: { canManage: boolean }) {
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tariffs")
      .then((r) => r.ok ? r.json() : [])
      .then(setTariffs)
      .finally(() => setLoading(false));
  }, []);

  const transferts = tariffs.filter((t) => t.type === "TRANSFERT");
  const colis = tariffs.filter((t) => t.type === "COLIS");

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transferts</CardTitle>
          <p className="text-sm text-muted-foreground">
            Frais appliqués aux transferts d&apos;argent (actuellement: 2% du montant)
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement...</p>
          ) : transferts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune grille tarifaire configurée. Les frais par défaut sont de 2%.
            </p>
          ) : (
            <div className="space-y-2">
              {transferts.map((t) => (
                <div
                  key={t.id}
                  className="flex justify-between items-center py-2 border-b last:border-0 text-sm"
                >
                  <span>{t.agency.name}</span>
                  <span>
                    {t.minAmount != null && t.maxAmount != null
                      ? `${formatCurrency(t.minAmount)} - ${formatCurrency(t.maxAmount)}`
                      : "Tous montants"}
                    : {t.rate * 100}%
                    {t.fixedFee != null && ` + ${formatCurrency(t.fixedFee)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Colis</CardTitle>
          <p className="text-sm text-muted-foreground">
            Frais appliqués aux envois de colis (actuellement: 500 CDF/kg)
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement...</p>
          ) : colis.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune grille tarifaire configurée. Les frais par défaut sont de 500 CDF/kg.
            </p>
          ) : (
            <div className="space-y-2">
              {colis.map((t) => (
                <div
                  key={t.id}
                  className="flex justify-between items-center py-2 border-b last:border-0 text-sm"
                >
                  <span>{t.agency.name}</span>
                  <span>
                    {t.minWeight != null && t.maxWeight != null
                      ? `${t.minWeight} - ${t.maxWeight} kg`
                      : "Tous poids"}
                    : {t.rate * 100}% {t.fixedFee != null && `+ ${formatCurrency(t.fixedFee)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
