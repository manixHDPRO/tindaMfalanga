"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

type ClientItem = { id: string; firstName: string; lastName: string; phone: string };
type AgencyItem = { id: string; name: string };
type ClientsApiResponse = {
  data?: ClientItem[];
};

const FEE_RATE = 0.02;

type Props = {
  clients?: ClientItem[];
  agencies?: AgencyItem[];
  defaultAgencyId?: string;
  children: React.ReactNode;
};

export function NouveauTransfertModal({ clients: initialClients, agencies: initialAgencies, defaultAgencyId, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState(0);
  const [expediteurId, setExpediteurId] = useState("");
  const [beneficiaireId, setBeneficiaireId] = useState("");
  const [agencyId, setAgencyId] = useState(defaultAgencyId || "");
  const [notes, setNotes] = useState("");
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  const [clients, setClients] = useState<ClientItem[]>(initialClients ?? []);
  const [agencies, setAgencies] = useState<AgencyItem[]>(initialAgencies ?? []);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const amt = parseFloat(amount) || 0;
    setFee(Math.round(amt * FEE_RATE));
  }, [amount]);

  useEffect(() => {
    if (open) {
      setLoadingData(true);
      const agency = agencyId || defaultAgencyId;
      const clientsUrl = agency ? `/api/clients?agencyId=${encodeURIComponent(agency)}` : "/api/clients";
      Promise.all([
        fetch("/api/exchange-rates").then((r) => r.json()).catch(() => ({})),
        fetch(clientsUrl).then((r) => r.json() as Promise<ClientItem[] | ClientsApiResponse>),
        fetch("/api/agencies").then((r) => r.json()),
      ])
        .then(([rates, cl, ag]) => {
          setExchangeRates(rates);
          const clientsList = Array.isArray(cl) ? cl : Array.isArray(cl?.data) ? cl.data : [];
          setClients(clientsList);
          setAgencies(Array.isArray(ag) ? ag : []);
        })
        .finally(() => setLoadingData(false));
    }
  }, [open, agencyId, defaultAgencyId]);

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
      setOpen(false);
      router.push(`/transferts/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  function handleOpenChange(isOpen: boolean) {
    if (isOpen) {
      const agency = agencyId || defaultAgencyId;
      const url = agency ? `/api/caisse/status?agencyId=${encodeURIComponent(agency)}` : "/api/caisse/status";
      fetch(url)
        .then((r) => r.json())
        .then((data) => {
          if (data.hasOpenBox) setOpen(true);
          else window.dispatchEvent(new CustomEvent("caisse-closed"));
        })
        .catch(() => {});
      return;
    }
    setAmount("");
    setExpediteurId("");
    setBeneficiaireId("");
    setNotes("");
    setError("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nouveau transfert</DialogTitle>
          <DialogDescription>Créez un transfert d&apos;argent</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {loadingData ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
          <div className="space-y-2">
            <Label>Expéditeur</Label>
            <Select value={expediteurId} onValueChange={setExpediteurId} required disabled={loadingData}>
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
          <div className="grid gap-4 grid-cols-2">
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
          {exchangeRates && Object.keys(exchangeRates).length > 0 && amount && parseFloat(amount) > 0 && (
            <div className="p-3 rounded border text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Équivalents (taux configurés):</p>
              {["USD", "ZAR", "EUR"].map(
                (cur) =>
                  exchangeRates[cur] &&
                  exchangeRates[cur] > 0 && (
                    <p key={cur}>
                      {((parseFloat(amount) || 0) / exchangeRates[cur]).toLocaleString("fr-FR", {
                        maximumFractionDigits: 2,
                      })}{" "}
                      {cur}
                    </p>
                  )
              )}
            </div>
          )}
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
          </>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Création..." : "Créer le transfert"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
