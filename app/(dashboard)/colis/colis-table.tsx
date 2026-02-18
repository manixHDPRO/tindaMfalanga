"use client";

import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import { Search, ArrowDown, ShoppingBag, MapPin } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import type { Colis, Client, Agency } from "@prisma/client";

const statusLabels: Record<string, string> = {
  ENREGISTRE: "EN TRANSIT",
  EN_TRANSIT: "EN TRANSIT",
  ARRIVE: "ARRIVÉ EN AGENCE",
  PRET_A_RETIRER: "PRÊT À RETIRER",
  RETIRE: "LIVRÉ",
  INCIDENT: "INCIDENT",
};

const statusStyles: Record<string, string> = {
  ENREGISTRE: "bg-blue-100 text-blue-700",
  EN_TRANSIT: "bg-blue-100 text-blue-700",
  ARRIVE: "bg-violet-100 text-violet-700",
  PRET_A_RETIRER: "bg-amber-100 text-amber-700",
  RETIRE: "bg-emerald-100 text-emerald-700",
  INCIDENT: "bg-red-100 text-red-700",
};

type C = Colis & { expediteur: Client; destinataire: Client; agency: Agency };

const PAGE_SIZE = 10;

export function ColisTable({ colis }: { colis: C[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const filtered = colis.filter((c) => {
    const matchSearch =
      c.trackingCode.toLowerCase().includes(search.toLowerCase()) ||
      c.expediteur.firstName.toLowerCase().includes(search.toLowerCase()) ||
      c.expediteur.lastName.toLowerCase().includes(search.toLowerCase()) ||
      c.destinataire.firstName.toLowerCase().includes(search.toLowerCase()) ||
      c.destinataire.lastName.toLowerCase().includes(search.toLowerCase()) ||
      c.destinataire.phone.includes(search);
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  useEffect(() => setPage(1), [search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un code tracking..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            Filtrer par statut:
          </span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px] rounded-lg">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="ENREGISTRE">Enregistré</SelectItem>
              <SelectItem value="EN_TRANSIT">En transit</SelectItem>
              <SelectItem value="ARRIVE">Arrivé</SelectItem>
              <SelectItem value="PRET_A_RETIRER">Prêt à retirer</SelectItem>
              <SelectItem value="RETIRE">Livré</SelectItem>
              <SelectItem value="INCIDENT">Incident</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border shadow-sm overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="text-xs font-semibold">TRACKING</TableHead>
              <TableHead className="text-xs font-semibold">EXPÉDITEUR / DEST.</TableHead>
              <TableHead className="text-xs font-semibold">DÉTAILS</TableHead>
              <TableHead className="text-xs font-semibold">DERNIÈRE POSITION</TableHead>
              <TableHead className="text-xs font-semibold">STATUT</TableHead>
              <TableHead className="text-xs font-semibold">FRAIS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                  Aucun colis trouvé
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((c) => (
                <TableRow key={c.id} className="hover:bg-muted/30 text-sm">
                  <TableCell className="py-2">
                    <Link
                      href={`/colis/${c.id}`}
                      className="font-mono font-bold text-primary hover:underline block"
                    >
                      {c.trackingCode}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      Créé le {new Date(c.createdAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })}
                    </span>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="flex flex-col">
                      <span>{c.expediteur.firstName} {c.expediteur.lastName}</span>
                      <ArrowDown className="h-3 w-3 my-0.5" />
                      <span>{c.destinataire.firstName} {c.destinataire.lastName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="flex items-center gap-1.5">
                      <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                      <span>{c.weight} kg</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span>{c.agency?.name || "—"}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusStyles[c.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {statusLabels[c.status] || c.status}
                    </span>
                  </TableCell>
                  <TableCell className="py-2 font-semibold">
                    {formatCurrency(c.fee)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <DataTablePagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
}
