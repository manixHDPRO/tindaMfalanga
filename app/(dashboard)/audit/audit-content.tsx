"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import { FileText, Loader2 } from "lucide-react";

const ACTIONS = [
  { value: "", label: "Toutes les actions" },
  { value: "CONNEXION", label: "Connexion" },
  { value: "TRANSFERT_CREATION", label: "Transfert créé" },
  { value: "TRANSFERT_RETRAIT", label: "Transfert retiré" },
  { value: "TRANSFERT_SUPPRESSION", label: "Transfert supprimé" },
  { value: "COLIS_CREATION", label: "Colis créé" },
  { value: "COLIS_MAJ_STATUT", label: "Colis - maj statut" },
  { value: "CLIENT_CREATION", label: "Client créé" },
  { value: "AGENCE_CREATION", label: "Agence créée" },
  { value: "USER_CREATION", label: "Utilisateur créé" },
  { value: "TAUX_MAJ", label: "Taux de change" },
  { value: "CAISSE_OUVERTURE", label: "Caisse ouverte" },
  { value: "CAISSE_FERMETURE", label: "Caisse fermée" },
  { value: "CAISSE_MOUVEMENT", label: "Mouvement caisse" },
];

const ENTITIES = [
  { value: "", label: "Toutes les entités" },
  { value: "User", label: "Utilisateur" },
  { value: "Transfert", label: "Transfert" },
  { value: "Colis", label: "Colis" },
  { value: "Client", label: "Client" },
  { value: "Agency", label: "Agence" },
  { value: "ExchangeRate", label: "Taux de change" },
  { value: "CashBox", label: "Caisse" },
  { value: "CashMovement", label: "Mouvement caisse" },
];

type AuditLog = {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: { name: string; email: string; role: string } | null;
};

export function AuditContent() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split("T")[0];
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (action) params.set("action", action);
      if (entity) params.set("entity", entity);
      if (dateFrom) params.set("from", dateFrom);
      if (dateTo) params.set("to", dateTo);
      const res = await fetch(`/api/audit?${params}`);
      if (!res.ok) throw new Error("Erreur");
      const data = await res.json();
      setLogs(data.logs);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, pageSize, action, entity, dateFrom, dateTo]);

  const formatDate = (d: string) =>
    new Date(d).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "medium",
    });

  const formatAction = (a: string) => ACTIONS.find((x) => x.value === a)?.label || a;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label className="text-xs">Action</Label>
              <Select value={action || "all"} onValueChange={(v) => { setAction(v === "all" ? "" : v); setPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  {ACTIONS.map((a) => (
                    <SelectItem key={a.value || "all"} value={a.value || "all"}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Entité</Label>
              <Select value={entity || "all"} onValueChange={(v) => { setEntity(v === "all" ? "" : v); setPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITIES.map((e) => (
                    <SelectItem key={e.value || "all"} value={e.value || "all"}>
                      {e.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Du</Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Au</Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {total} entrée{total !== 1 ? "s" : ""}
          </p>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mb-3 opacity-50" />
            <p>Aucun log trouvé</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium">Date</th>
                    <th className="px-4 py-3 text-left font-medium">Action</th>
                    <th className="px-4 py-3 text-left font-medium">Entité</th>
                    <th className="px-4 py-3 text-left font-medium">Détails</th>
                    <th className="px-4 py-3 text-left font-medium">Utilisateur</th>
                    <th className="px-4 py-3 text-left font-medium">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                      <td className="px-4 py-3">{formatAction(log.action)}</td>
                      <td className="px-4 py-3">{log.entity}</td>
                      <td className="px-4 py-3 max-w-xs truncate" title={log.details || ""}>
                        {log.details || "-"}
                      </td>
                      <td className="px-4 py-3">
                        {log.user ? `${log.user.name} (${log.user.role})` : "-"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{log.ipAddress || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataTablePagination
              page={page}
              pageSize={pageSize}
              totalItems={total}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
