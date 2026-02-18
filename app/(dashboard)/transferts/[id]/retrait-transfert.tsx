"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const WITHDRAW_CURRENCIES = [
  { value: "CDF", label: "CDF" },
  { value: "USD", label: "USD" },
  { value: "ZAR", label: "ZAR" },
  { value: "EUR", label: "EUR" },
];

export function RetraitTransfert({
  transfertId,
  reference,
  secretCode,
  amount,
  currency,
}: {
  transfertId: string;
  reference: string;
  secretCode: string;
  amount: number;
  currency: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [withdrawCurrency, setWithdrawCurrency] = useState("CDF");
  const [rateToCdf, setRateToCdf] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const withdrawAmount =
    withdrawCurrency === "CDF"
      ? amount
      : rateToCdf && parseFloat(rateToCdf) > 0
        ? amount / parseFloat(rateToCdf)
        : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (secretCode && code !== secretCode) {
      setError("Code secret incorrect");
      return;
    }
    if (withdrawCurrency !== "CDF" && (!rateToCdf || parseFloat(rateToCdf) <= 0)) {
      setError("Saisissez le taux de change (ex: 2500 pour 1 USD = 2500 CDF)");
      return;
    }
    setLoading(true);
    try {
      const body: Record<string, unknown> = { secretCode: code };
      if (withdrawCurrency !== "CDF") {
        body.withdrawCurrency = withdrawCurrency;
        body.exchangeRateAtWithdrawal = parseFloat(rateToCdf);
        body.withdrawAmount = amount / parseFloat(rateToCdf);
      }
      const res = await fetch(`/api/transferts/${transfertId}/retrait`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Effectuer le retrait</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Retrait du transfert {reference}</DialogTitle>
          <DialogDescription>
            Demandez le code secret au bénéficiaire et saisissez-le ci-dessous.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="code">Code secret</Label>
              <Input
                id="code"
                type="text"
                placeholder="000000"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Devise du retrait</Label>
                <Select value={withdrawCurrency} onValueChange={setWithdrawCurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WITHDRAW_CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {withdrawCurrency !== "CDF" && (
                <div className="space-y-2">
                  <Label>Taux (1 {withdrawCurrency} = ? CDF)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="ex: 2500"
                    value={rateToCdf}
                    onChange={(e) => setRateToCdf(e.target.value)}
                  />
                </div>
              )}
            </div>
            {withdrawAmount != null && withdrawCurrency !== "CDF" && (
              <p className="text-sm text-muted-foreground">
                Montant reçu: {withdrawAmount.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} {withdrawCurrency}
              </p>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Validation..." : "Confirmer le retrait"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
