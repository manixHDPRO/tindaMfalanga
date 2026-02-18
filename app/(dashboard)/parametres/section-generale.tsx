"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CloudOff, Cloud, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type SyncStatus = {
  lastBackupAt: string | null;
  pending: { transferts: number; colis: number; clients: number; total: number };
};

export function SectionGenerale() {
  const [sync, setSync] = useState<SyncStatus | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchSync() {
    try {
      const res = await fetch("/api/backup/status");
      if (res.ok) setSync(await res.json());
    } catch {
      setSync(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSync();
    const t = setInterval(fetchSync, 30_000);
    return () => clearInterval(t);
  }, []);

  async function runSync() {
    try {
      const res = await fetch("/api/backup/sync", { method: "POST" });
      if (res.ok) await fetchSync();
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              {sync?.pending?.total ? (
                <CloudOff className="h-5 w-5 text-amber-500" />
              ) : (
                <Cloud className="h-5 w-5 text-emerald-500" />
              )}
              Synchronisation Supabase
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {loading ? (
                "Chargement..."
              ) : sync?.pending?.total ? (
                <>
                  <span className="font-semibold text-amber-600">{sync.pending.total}</span>{" "}
                  information{sync.pending.total > 1 ? "s" : ""} en attente de synchronisation
                  {sync.lastBackupAt && (
                    <span className="block text-xs mt-0.5">
                      Dernière synchro: {new Date(sync.lastBackupAt).toLocaleString("fr-FR")}
                    </span>
                  )}
                </>
              ) : (
                <>
                  Toutes les données sont synchronisées
                  {sync?.lastBackupAt && (
                    <span className="block text-xs mt-0.5">
                      Dernière synchro: {new Date(sync.lastBackupAt).toLocaleString("fr-FR")}
                    </span>
                  )}
                </>
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={runSync} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Synchroniser
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {sync?.pending && sync.pending.total > 0 && (
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span>Transferts: {sync.pending.transferts}</span>
              <span>Colis: {sync.pending.colis}</span>
              <span>Clients: {sync.pending.clients}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Paramètres généraux</CardTitle>
          <p className="text-sm text-muted-foreground">
            Informations de base de la plateforme
          </p>
        </CardHeader>
        <CardContent className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="appName">Nom de l&apos;application</Label>
            <Input id="appName" defaultValue="TindaMfanga" disabled className="bg-muted" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="currency">Devise par défaut</Label>
            <Input id="currency" defaultValue="CDF" disabled className="bg-muted" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Pays par défaut</Label>
            <Input id="country" defaultValue="RDC" disabled className="bg-muted" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

