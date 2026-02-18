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

const FEE_PER_KG = 500;

type Props = {
  clients?: ClientItem[];
  agencies?: AgencyItem[];
  defaultAgencyId?: string;
  children: React.ReactNode;
};

export function NouveauColisModal({ defaultAgencyId, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [weight, setWeight] = useState("");
  const [expediteurId, setExpediteurId] = useState("");
  const [destinataireId, setDestinataireId] = useState("");
  const [agencyId, setAgencyId] = useState(defaultAgencyId || "");
  const [nature, setNature] = useState("");
  const [declaredValue, setDeclaredValue] = useState("");
  const [notes, setNotes] = useState("");
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [agencies, setAgencies] = useState<AgencyItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (open) {
      setLoadingData(true);
      const agency = agencyId || defaultAgencyId;
      const clientsUrl = agency ? `/api/clients?agencyId=${encodeURIComponent(agency)}` : "/api/clients";
      Promise.all([
        fetch(clientsUrl).then((r) => r.json() as Promise<ClientItem[] | ClientsApiResponse>),
        fetch("/api/agencies").then((r) => r.json()),
      ])
        .then(([cl, ag]) => {
          const clientsList = Array.isArray(cl) ? cl : Array.isArray(cl?.data) ? cl.data : [];
          setClients(clientsList);
          setAgencies(Array.isArray(ag) ? ag : []);
        })
        .finally(() => setLoadingData(false));
    }
  }, [open, agencyId, defaultAgencyId]);

  const w = parseFloat(weight) || 0;
  const calculatedFee = Math.ceil(w * FEE_PER_KG);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/colis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expediteurId,
          destinataireId,
          weight: w,
          fee: calculatedFee,
          agencyId: agencyId || defaultAgencyId,
          nature: nature || undefined,
          declaredValue: declaredValue ? parseFloat(declaredValue) : undefined,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setOpen(false);
      router.push(`/colis/${data.id}`);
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
    setWeight("");
    setExpediteurId("");
    setDestinataireId("");
    setNature("");
    setDeclaredValue("");
    setNotes("");
    setError("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nouveau colis</DialogTitle>
          <DialogDescription>Enregistrer un envoi de colis</DialogDescription>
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
                <SelectValue placeholder="Sélectionner" />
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
            <Label>Destinataire</Label>
            <Select value={destinataireId} onValueChange={setDestinataireId} required disabled={loadingData}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner" />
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
              <Label htmlFor="weight">Poids (kg)</Label>
              <Input
                id="weight"
                type="number"
                min="0.1"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Frais (500 CDF/kg)</Label>
              <Input value={calculatedFee} readOnly className="bg-muted" />
            </div>
          </div>
          <div className="grid gap-4 grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nature">Nature / Contenu</Label>
              <Input id="nature" value={nature} onChange={(e) => setNature(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="declaredValue">Valeur déclarée (CDF)</Label>
              <Input
                id="declaredValue"
                type="number"
                value={declaredValue}
                onChange={(e) => setDeclaredValue(e.target.value)}
              />
            </div>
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
          </>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Création..." : "Enregistrer le colis"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
