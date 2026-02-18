"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign } from "lucide-react";

const CURRENCIES = [
  { code: "USD", label: "Dollar américain" },
  { code: "ZAR", label: "Rand sud-africain" },
  { code: "EUR", label: "Euro" },
];

export function SectionTauxChange({ canManage }: { canManage: boolean }) {
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/exchange-rates")
      .then((r) => r.json())
      .then((data) => {
        setRates(data);
        const e: Record<string, string> = {};
        CURRENCIES.forEach((c) => {
          e[c.code] = String(data[c.code] ?? "");
        });
        setEdits(e);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(currency: string) {
    const val = parseFloat(edits[currency]);
    if (isNaN(val) || val <= 0) return;
    setSaving(currency);
    try {
      const res = await fetch("/api/exchange-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency, rateToCdf: val }),
      });
      if (!res.ok) throw new Error("Erreur");
      const data = await res.json();
      setRates((p) => ({ ...p, [currency]: data.rateToCdf }));
      setEdits((p) => ({ ...p, [currency]: String(data.rateToCdf) }));
    } finally {
      setSaving(null);
    }
  }

  if (loading) return <p className="text-muted-foreground">Chargement...</p>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Taux de change
        </CardTitle>
        <CardDescription>
          Définissez le taux par rapport au CDF. Ex: 2500 = 1 USD = 2500 CDF.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {CURRENCIES.map((c) => (
          <div key={c.code} className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <Label>{c.label} (1 {c.code} = ? CDF)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={edits[c.code] ?? ""}
                onChange={(e) => setEdits((p) => ({ ...p, [c.code]: e.target.value }))}
                disabled={!canManage}
                placeholder="ex: 2500"
              />
            </div>
            {canManage && (
              <Button
                onClick={() => handleSave(c.code)}
                disabled={saving === c.code || !edits[c.code] || parseFloat(edits[c.code]) <= 0}
                className="mt-6 sm:mt-0"
              >
                {saving === c.code ? "Enregistrement..." : "Enregistrer"}
              </Button>
            )}
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Ces taux servent à afficher les équivalents lors de la création et à documenter le taux utilisé au retrait.
        </p>
      </CardContent>
    </Card>
  );
}
