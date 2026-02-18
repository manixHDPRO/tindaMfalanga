"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Lock } from "lucide-react";

export function FermerCaisse({
  cashBoxId,
  code,
  currentAmount,
  onSuccess,
}: {
  cashBoxId: string;
  code: string;
  currentAmount: number;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [actualCount, setActualCount] = useState("");
  const [discrepancyNote, setDiscrepancyNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const count = parseFloat(actualCount);
      if (isNaN(count) || count < 0) {
        throw new Error("Montant invalide");
      }
      const res = await fetch("/api/caisse/fermer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cashBoxId,
          actualCount: count,
          discrepancyNote: discrepancyNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setOpen(false);
      setActualCount("");
      setDiscrepancyNote("");
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  const discrepancy =
    actualCount && !isNaN(parseFloat(actualCount))
      ? parseFloat(actualCount) - currentAmount
      : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="text-amber-600 border-amber-200 hover:bg-amber-50">
          <Lock className="h-4 w-4 mr-2" />
          Fermer la caisse
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Clôture de caisse {code}</DialogTitle>
          <DialogDescription>
            Comptez physiquement les espèces dans la caisse et saisissez le montant. Le solde théorique
            doit correspondre au montant compté.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-sm text-muted-foreground">Solde théorique (système)</p>
            <p className="text-xl font-bold">{formatCurrency(currentAmount)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="actual">Montant compté (CDF)</Label>
            <Input
              id="actual"
              type="number"
              min="0"
              step="1"
              value={actualCount}
              onChange={(e) => setActualCount(e.target.value)}
              placeholder="Saisissez le montant compté"
              required
            />
          </div>
          {discrepancy !== null && discrepancy !== 0 && (
            <div
              className={`rounded-lg p-4 ${
                discrepancy > 0 ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800"
              }`}
            >
              <p className="text-sm font-medium">
                Écart : {discrepancy > 0 ? "+" : ""}
                {formatCurrency(discrepancy)} ({discrepancy > 0 ? "surplus" : "manque"})
              </p>
              <div className="mt-2">
                <Label htmlFor="note" className="text-xs">
                  Motif (recommandé en cas d&apos;écart)
                </Label>
                <Input
                  id="note"
                  value={discrepancyNote}
                  onChange={(e) => setDiscrepancyNote(e.target.value)}
                  placeholder="Ex: Rendu monnaie erroné, erreur de saisie..."
                  className="mt-1"
                />
              </div>
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Clôture..." : "Clôturer la caisse"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
