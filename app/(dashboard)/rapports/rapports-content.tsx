"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import {
  ArrowRightLeft,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  Loader2,
  Banknote,
  Calendar,
} from "lucide-react";

type RapportData = {
  period: string;
  dateRange: { start: string; end: string };
  transfertsCreés: {
    count: number;
    amountSum: number;
    feeSum: number;
    totalPaidSum: number;
  };
  transfertsRetirés: {
    count: number;
    amountSum: number;
    withdrawAmountSum: number;
  };
  colisCréés: {
    count: number;
    weightSum: number;
    feeSum: number;
  };
  colisRetirés: { count: number };
  mouvementsCaisse: Array< { type: string; count: number; amountSum: number } >;
};

const PERIODS = [
  { value: "jour", label: "Journalier" },
  { value: "mois", label: "Mensuel" },
  { value: "semestre", label: "Semestriel" },
  { value: "annee", label: "Annuel" },
];

const MOIS_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const TYPE_MOUVEMENT: Record<string, string> = {
  TRANSFERT_ENVOI: "Envoi transfert",
  TRANSFERT_RETRAIT: "Retrait transfert",
  COLIS: "Colis",
  ALIMENTATION: "Alimentation caisse",
  ENTREE: "Entrée",
  SORTIE: "Sortie",
  RETRAIT: "Retrait caisse",
};

type Agency = { id: string; name: string; code: string };

export function RapportsContent({
  agences,
  defaultAgencyId,
}: {
  agences: Agency[];
  defaultAgencyId?: string;
}) {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const [period, setPeriod] = useState<"jour" | "mois" | "semestre" | "annee">("jour");
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [semestre, setSemestre] = useState(now.getMonth() < 6 ? 1 : 2);
  const [agencyId, setAgencyId] = useState(defaultAgencyId || "");
  const [data, setData] = useState<RapportData | null>(null);
  const [loading, setLoading] = useState(true);

  const buildParams = () => {
    const params = new URLSearchParams();
    params.set("period", period);
    if (period === "jour") {
      params.set("date", date);
    } else if (period === "mois") {
      params.set("date", `${year}-${String(month).padStart(2, "0")}-01`);
      params.set("month", String(month));
    } else if (period === "semestre") {
      params.set("date", `${year}-${semestre === 1 ? "01" : "07"}-01`);
      params.set("semestre", String(semestre));
    } else {
      params.set("date", `${year}-01-01`);
    }
    if (agencyId) params.set("agencyId", agencyId);
    return params;
  };

  const fetchRapports = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rapports?${buildParams()}`);
      if (!res.ok) throw new Error("Erreur");
      const json = await res.json();
      setData(json);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRapports();
  }, [period, date, month, year, semestre, agencyId]);

  const formatPeriodLabel = () => {
    if (period === "jour") return new Date(date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    if (period === "mois") return `${MOIS_LABELS[month - 1]} ${year}`;
    if (period === "semestre") return `Semestre ${semestre} (${semestre === 1 ? "Jan–Juin" : "Juil–Déc"}) ${year}`;
    return `Année ${year}`;
  };

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5" />
            Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label>Période</Label>
              <Select value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERIODS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {period === "jour" && (
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            )}

            {period === "mois" && (
              <>
                <div className="space-y-2">
                  <Label>Mois</Label>
                  <Select value={String(month)} onValueChange={(v) => setMonth(parseInt(v, 10))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MOIS_LABELS.map((m, i) => (
                        <SelectItem key={i} value={String(i + 1)}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Année</Label>
                  <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v, 10))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {period === "semestre" && (
              <>
                <div className="space-y-2">
                  <Label>Semestre</Label>
                  <Select value={String(semestre)} onValueChange={(v) => setSemestre(parseInt(v, 10))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">S1 (Janvier–Juin)</SelectItem>
                      <SelectItem value="2">S2 (Juillet–Décembre)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Année</Label>
                  <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v, 10))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {period === "annee" && (
              <div className="space-y-2">
                <Label>Année</Label>
                <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v, 10))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {agences.length > 1 && (
              <div className="space-y-2">
                <Label>Agence</Label>
                <Select value={agencyId || "all"} onValueChange={(v) => setAgencyId(v === "all" ? "" : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Toutes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les agences</SelectItem>
                    {agences.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} ({a.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      ) : data ? (
        <>
          <p className="text-sm font-medium text-muted-foreground capitalize">
            {formatPeriodLabel()}
          </p>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Transferts créés
                </CardTitle>
                <ArrowRightLeft className="h-5 w-5 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{data.transfertsCreés.count}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Montant: {formatCurrency(data.transfertsCreés.amountSum)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Frais: {formatCurrency(data.transfertsCreés.feeSum)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Transferts retirés
                </CardTitle>
                <ArrowDownToLine className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{data.transfertsRetirés.count}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Montant versé: {formatCurrency(data.transfertsRetirés.amountSum)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Colis créés
                </CardTitle>
                <Package className="h-5 w-5 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{data.colisCréés.count}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Poids: {data.colisCréés.weightSum.toLocaleString("fr-FR")} kg
                </p>
                <p className="text-xs text-muted-foreground">
                  Frais: {formatCurrency(data.colisCréés.feeSum)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Colis retirés
                </CardTitle>
                <ArrowUpFromLine className="h-5 w-5 text-violet-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{data.colisRetirés.count}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5" />
                Mouvements de caisse
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.mouvementsCaisse.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun mouvement sur la période</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 font-medium">Type</th>
                        <th className="text-right py-2 font-medium">Opérations</th>
                        <th className="text-right py-2 font-medium">Total (CDF)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.mouvementsCaisse.map((m) => (
                        <tr key={m.type} className="border-b last:border-0">
                          <td className="py-2">{TYPE_MOUVEMENT[m.type] ?? m.type}</td>
                          <td className="text-right py-2">{m.count}</td>
                          <td className="text-right py-2 font-medium">
                            {formatCurrency(m.amountSum)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Impossible de charger les rapports. Réessayez.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
