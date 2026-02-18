"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Client, Agency } from "@prisma/client";

const FEE_RATE = 0.02;

export function TransfertForm({
  clients,
  agencies,
  defaultAgencyId,
}: {
  clients: Client[];
  agencies: Agency[];
  defaultAgencyId?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState(0);
  const [expediteurId, setExpediteurId] = useState("");
  const [beneficiaireId, setBeneficiaireId] = useState("");
  const [agencyId, setAgencyId] = useState(defaultAgencyId || "");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const amt = parseFloat(amount) || 0;
    setFee(Math.round(amt * FEE_RATE));
  }, [amount]);

  const totalPaid = (parseFloat(amount) || 0) + fee;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/transferts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expediteurId,
          beneficiaireId,
          amount: parseFloat(amount),
          fee,
          currency: "CDF",
          agencyId: agencyId || defaultAgencyId,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      router.push(`/transferts/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Détails du transfert</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Expéditeur</Label>
            <Select value={expediteurId} onValueChange={setExpediteurId} required>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner le client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.firstName} {c.lastName} - {c.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Bénéficiaire</Label>
            <Select value={beneficiaireId} onValueChange={setBeneficiaireId} required>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner le bénéficiaire" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.firstName} {c.lastName} - {c.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="amount">Montant (CDF)</Label>
              <Input
                id="amount"
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Frais (2%)</Label>
              <Input value={fee} readOnly className="bg-muted" />
            </div>
          </div>
          <div className="p-3 rounded bg-muted text-sm font-medium">
            Total à payer: {totalPaid.toLocaleString("fr-FR")} CDF
          </div>
          {agencies.length > 0 && (
            <div className="space-y-2">
              <Label>Agence</Label>
              <Select value={agencyId} onValueChange={setAgencyId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  {agencies.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Création..." : "Créer le transfert"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
