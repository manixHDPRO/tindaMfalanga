import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { getLastBackupAt } from "@/lib/settings";

/**
 * GET /api/backup/status
 * Retourne la date du dernier backup et le nombre d'éléments en attente de synchronisation.
 */
export async function GET() {
  try {
    await requireAuth();

    const lastBackupAt = await getLastBackupAt();
    const agencyFilter = { agencyId: { not: null } }; // simplifié, peut être filtré par session

    const [transfertsPending, colisPending, clientsPending] = lastBackupAt
      ? await Promise.all([
          prisma.transfert.count({
            where: { updatedAt: { gt: lastBackupAt } },
          }),
          prisma.colis.count({
            where: { updatedAt: { gt: lastBackupAt } },
          }),
          prisma.client.count({
            where: { updatedAt: { gt: lastBackupAt } },
          }),
        ])
      : await Promise.all([
          prisma.transfert.count(),
          prisma.colis.count(),
          prisma.client.count(),
        ]);

    const total = transfertsPending + colisPending + clientsPending;

    return NextResponse.json({
      lastBackupAt: lastBackupAt?.toISOString() ?? null,
      pending: {
        transferts: transfertsPending,
        colis: colisPending,
        clients: clientsPending,
        total,
      },
    });
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}
