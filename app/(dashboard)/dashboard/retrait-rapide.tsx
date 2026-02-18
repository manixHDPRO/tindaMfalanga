"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Search, ArrowRightLeft, Package, Loader2, CheckCircle } from "lucide-react";

type LookupResult =
  | { type: "transfert"; data: TransfertData }
  | { type: "colis"; data: ColisData };

type TransfertData = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  beneficiaire: { firstName: string; lastName: string; phone: string };
  expediteur: { firstName: string; lastName: string };
  agency: { name: string };
};

type ColisData = {
  id: string;
  trackingCode: string;
  weight: number;
  fee: number;
  destinataire: { firstName: string; lastName: string; phone: string };
  expediteur: { firstName: string; lastName: string };
  agency: { name: string };
};

export function RetraitRapide() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [searching, setSearching] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [secretCode, setSecretCode] = useState("");
  const [withdrawCurrency, setWithdrawCurrency] = useState("CDF");
  const [rateToCdf, setRateToCdf] = useState("");
  const [successPopup, setSuccessPopup] = useState<LookupResult | null>(null);
  const [successWithdrawInfo, setSuccessWithdrawInfo] = useState<{
    currency: string;
    amount: number;
    rate: number;
  } | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const trimmed = code.trim();
    if (!trimmed || trimmed.length < 4) {
      setError("Saisissez au moins 4 caractères (réf. transfert ou code colis)");
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/retrait-rapide?code=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Non trouvé");
        return;
      }
      setResult(data);
      if (data.type === "transfert" && /^\d{6}$/.test(trimmed)) {
        setSecretCode(trimmed);
      } else {
        setSecretCode("");
      }
      setWithdrawCurrency("CDF");
      setRateToCdf("");
    } catch {
      setError("Erreur de recherche");
    } finally {
      setSearching(false);
    }
  }

  async function handleRetraitTransfert() {
    if (!result || result.type !== "transfert") return;
    const codeToCheck = secretCode.trim();
    if (!codeToCheck) {
      setError("Saisissez le code secret fourni par le bénéficiaire");
      return;
    }
    if (withdrawCurrency !== "CDF" && (!rateToCdf || parseFloat(rateToCdf) <= 0)) {
      setError("Saisissez le taux (ex: 2500 pour 1 USD = 2500 CDF)");
      return;
    }
    setError("");
    setValidating(true);
    try {
      const body: Record<string, unknown> = { secretCode: codeToCheck };
      if (withdrawCurrency !== "CDF") {
        body.withdrawCurrency = withdrawCurrency;
        body.exchangeRateAtWithdrawal = parseFloat(rateToCdf);
        body.withdrawAmount = result.data.amount / parseFloat(rateToCdf);
      }
      const res = await fetch(`/api/transferts/${result.data.id}/retrait`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((data as { error?: string })?.error || "Erreur");
        return;
      }
      setSuccessPopup(result);
      setSuccessWithdrawInfo(
        withdrawCurrency !== "CDF" && rateToCdf
          ? {
              currency: withdrawCurrency,
              amount: result.data.amount / parseFloat(rateToCdf),
              rate: parseFloat(rateToCdf),
            }
          : null
      );
      setResult(null);
      setCode("");
      setSecretCode("");
      setError("");
      router.refresh();
    } catch {
      setError("Erreur lors du retrait");
    } finally {
      setValidating(false);
    }
  }

  async function handleRetraitColis() {
    if (!result || result.type !== "colis") return;
    setError("");
    setValidating(true);
    try {
      const res = await fetch(`/api/colis/${result.data.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "RETIRE" }),
      });
      if (!res.ok) throw new Error("Erreur");
      setSuccessPopup(result);
      setResult(null);
      setCode("");
      setError("");
      router.refresh();
    } catch {
      setError("Erreur lors du retrait");
    } finally {
      setValidating(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Retrait rapide
        </CardTitle>
        <CardDescription>
          Saisissez la référence (ex: JAVQBU), le code secret à 6 chiffres (ex: 587003) ou le code colis pour afficher les informations et effectuer le retrait.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            placeholder="Code secret (587003), réf. (JAVQBU) ou code colis"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="font-mono"
            disabled={searching}
          />
          <Button type="submit" disabled={searching}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </form>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>

      <Dialog open={!!result} onOpenChange={(open) => { if (!open) { setResult(null); setError(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {result?.type === "transfert" ? (
                <span className="flex items-center gap-2 text-emerald-600">
                  <ArrowRightLeft className="h-5 w-5" />
                  Détails du transfert
                </span>
              ) : result?.type === "colis" ? (
                <span className="flex items-center gap-2 text-blue-600">
                  <Package className="h-5 w-5" />
                  Détails du colis
                </span>
              ) : null}
            </DialogTitle>
          </DialogHeader>
          {result && result.type === "transfert" && (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30 text-sm">
                <p><strong>Réf.:</strong> {result.data.reference}</p>
                <p><strong>Montant:</strong> {formatCurrency(result.data.amount, result.data.currency)}</p>
                <p><strong>Bénéficiaire:</strong> {result.data.beneficiaire.firstName} {result.data.beneficiaire.lastName}</p>
                <p><strong>Agence:</strong> {result.data.agency.name}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="secret">Code secret (fourni par le bénéficiaire)</Label>
                <Input
                  id="secret"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value.replace(/\D/g, ""))}
                  className="font-mono w-32"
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
                      <SelectItem value="CDF">CDF</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="ZAR">ZAR</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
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
                      placeholder="2500"
                      value={rateToCdf}
                      onChange={(e) => setRateToCdf(e.target.value)}
                    />
                  </div>
                )}
              </div>
              {withdrawCurrency !== "CDF" && rateToCdf && parseFloat(rateToCdf) > 0 && (
                <p className="text-xs text-muted-foreground">
                  Montant reçu: {(result.data.amount / parseFloat(rateToCdf)).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} {withdrawCurrency}
                </p>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button onClick={handleRetraitTransfert} disabled={validating} className="w-full">
                {validating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Validation...
                  </>
                ) : (
                  "Valider le retrait"
                )}
              </Button>
            </div>
          )}
          {result && result.type === "colis" && (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30 text-sm">
                <p><strong>Code:</strong> {result.data.trackingCode}</p>
                <p><strong>Poids:</strong> {result.data.weight} kg</p>
                <p><strong>Destinataire:</strong> {result.data.destinataire.firstName} {result.data.destinataire.lastName}</p>
                <p><strong>Agence:</strong> {result.data.agency.name}</p>
              </div>
              <Button onClick={handleRetraitColis} disabled={validating} className="w-full">
                {validating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Validation...
                  </>
                ) : (
                  "Valider le retrait"
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!successPopup} onOpenChange={(open) => { if (!open) { setSuccessPopup(null); setSuccessWithdrawInfo(null); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle className="h-5 w-5" />
              Retrait effectué
            </DialogTitle>
          </DialogHeader>
          {successPopup && successPopup.type === "transfert" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Le transfert a été retiré avec succès.</p>
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30 text-sm">
                <p><strong>Réf.:</strong> {successPopup.data.reference}</p>
                <p><strong>Montant:</strong> {formatCurrency(successPopup.data.amount, successPopup.data.currency)}</p>
                {successWithdrawInfo && (
                  <>
                    <p><strong>Montant reçu:</strong> {successWithdrawInfo.amount.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} {successWithdrawInfo.currency}</p>
                    <p><strong>Taux:</strong> 1 {successWithdrawInfo.currency} = {successWithdrawInfo.rate.toLocaleString("fr-FR")} {successPopup.data.currency}</p>
                  </>
                )}
                <p><strong>Bénéficiaire:</strong> {successPopup.data.beneficiaire.firstName} {successPopup.data.beneficiaire.lastName}</p>
                <p><strong>Agence:</strong> {successPopup.data.agency.name}</p>
              </div>
              <p className="text-xs text-muted-foreground">Un SMS a été envoyé à l&apos;expéditeur.</p>
            </div>
          )}
          {successPopup && successPopup.type === "colis" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Le colis a été retiré avec succès.</p>
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30 text-sm">
                <p><strong>Code:</strong> {successPopup.data.trackingCode}</p>
                <p><strong>Poids:</strong> {successPopup.data.weight} kg</p>
                <p><strong>Destinataire:</strong> {successPopup.data.destinataire.firstName} {successPopup.data.destinataire.lastName}</p>
                <p><strong>Agence:</strong> {successPopup.data.agency.name}</p>
              </div>
              <p className="text-xs text-muted-foreground">Un SMS a été envoyé à l&apos;expéditeur.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
