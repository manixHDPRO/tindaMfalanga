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
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Search, Filter, Download, Pencil } from "lucide-react";
import { SupprimerTransfertInline } from "./supprimer-transfert-inline";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import { formatCurrency } from "@/lib/utils";
import type { Transfert, Client } from "@prisma/client";

const statusLabels: Record<string, string> = {
  BROUILLON: "EN ATTENTE",
  VALIDE: "EN ATTENTE",
  EMIS: "EN ATTENTE",
  DISPONIBLE: "DISPONIBLE",
  RETIRE: "RETIRÉ",
  ANNULE: "ANNULÉS",
  REMBOURSE: "Remboursé",
  LITIGE: "Litige",
};

const statusStyles: Record<string, string> = {
  BROUILLON: "bg-amber-100 text-amber-700",
  VALIDE: "bg-amber-100 text-amber-700",
  EMIS: "bg-amber-100 text-amber-700",
  DISPONIBLE: "bg-blue-100 text-blue-700",
  RETIRE: "bg-emerald-100 text-emerald-700",
  ANNULE: "bg-red-100 text-red-700",
  REMBOURSE: "bg-slate-100 text-slate-700",
  LITIGE: "bg-red-100 text-red-700",
};

type T = Transfert & { expediteur: Client; beneficiaire: Client };

function getShortCode(ref: string): string {
  const parts = ref.split("-");
  if (parts.length >= 3) return parts[2].slice(0, 6).toUpperCase();
  return ref.replace(/^TRF-/, "").slice(0, 6).toUpperCase();
}

const PAGE_SIZE = 10;

export function TransfertsTable({ transferts, isAdmin }: { transferts: T[]; isAdmin?: boolean }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const filtered = transferts.filter(
    (t) =>
      t.reference.toLowerCase().includes(search.toLowerCase()) ||
      t.expediteur.firstName.toLowerCase().includes(search.toLowerCase()) ||
      t.expediteur.lastName.toLowerCase().includes(search.toLowerCase()) ||
      t.beneficiaire.firstName.toLowerCase().includes(search.toLowerCase()) ||
      t.beneficiaire.lastName.toLowerCase().includes(search.toLowerCase()) ||
      t.beneficiaire.phone.includes(search)
  );

  useEffect(() => setPage(1), [search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  function handleExport() {
    const csv = [
      ["Code", "Expéditeur", "Bénéficiaire", "Montant", "Statut"].join(","),
      ...filtered.map((t) =>
        [
          t.reference,
          `${t.expediteur.firstName} ${t.expediteur.lastName}`,
          `${t.beneficiaire.firstName} ${t.beneficiaire.lastName}`,
          t.amount,
          statusLabels[t.status] || t.status,
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transferts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Search, Filter, Export */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un code, un nom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-lg"
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" className="rounded-lg">
            <Filter className="h-4 w-4 mr-2" />
            Filtres
          </Button>
          <Button variant="outline" size="sm" className="rounded-lg" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Exporter
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border shadow-sm overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="text-xs font-semibold">CODE RETRAIT</TableHead>
              <TableHead className="text-xs font-semibold">EXPÉDITEUR</TableHead>
              <TableHead className="text-xs font-semibold">BÉNÉFICIAIRE</TableHead>
              <TableHead className="text-xs font-semibold">MONTANT NET</TableHead>
              <TableHead className="text-xs font-semibold">STATUT</TableHead>
              <TableHead className="text-xs font-semibold text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                  Aucun transfert trouvé
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((t) => (
                <TableRow key={t.id} className="hover:bg-muted/30 text-sm">
                  <TableCell className="py-2">
                    <Link
                      href={`/transferts/${t.id}`}
                      className="font-mono font-medium text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      {getShortCode(t.reference)}
                    </Link>
                  </TableCell>
                  <TableCell className="py-2">
                    {t.expediteur.firstName} {t.expediteur.lastName}
                  </TableCell>
                  <TableCell className="py-2">
                    {t.beneficiaire.firstName} {t.beneficiaire.lastName}
                  </TableCell>
                  <TableCell className="py-2 font-semibold">
                    {formatCurrency(t.amount, t.currency)}
                  </TableCell>
                  <TableCell className="py-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusStyles[t.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {statusLabels[t.status] || t.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link href={`/transferts/${t.id}`} title="Voir / Modifier">
                          <Pencil className="h-4 w-4 text-muted-foreground" />
                        </Link>
                      </Button>
                      {isAdmin && (
                        <SupprimerTransfertInline
                          transfertId={t.id}
                          reference={t.reference}
                        />
                      )}
                    </div>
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
