import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

type Period = "jour" | "mois" | "semestre" | "annee";

function getDateRange(period: Period, dateStr: string, month?: number, semestre?: number) {
  const d = new Date(dateStr);
  let start: Date;
  let end: Date;

  switch (period) {
    case "jour":
      start = new Date(d);
      start.setHours(0, 0, 0, 0);
      end = new Date(d);
      end.setHours(23, 59, 59, 999);
      break;
    case "mois": {
      const m = month ?? d.getMonth() + 1;
      const y = d.getFullYear();
      start = new Date(y, m - 1, 1, 0, 0, 0, 0);
      end = new Date(y, m, 0, 23, 59, 59, 999);
      break;
    }
    case "semestre": {
      const s = semestre ?? (d.getMonth() < 6 ? 1 : 2);
      const y = d.getFullYear();
      const startMonth = s === 1 ? 0 : 6;
      const endMonth = s === 1 ? 5 : 11;
      start = new Date(y, startMonth, 1, 0, 0, 0, 0);
      end = new Date(y, endMonth + 1, 0, 23, 59, 59, 999);
      break;
    }
    case "annee":
    default: {
      const y = d.getFullYear();
      start = new Date(y, 0, 1, 0, 0, 0, 0);
      end = new Date(y, 11, 31, 23, 59, 59, 999);
      break;
    }
  }
  return { start, end };
}

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") || "jour") as Period;
    const dateStr = searchParams.get("date") || new Date().toISOString().split("T")[0];
    const month = searchParams.get("month") ? parseInt(searchParams.get("month")!, 10) : undefined;
    const semestre = searchParams.get("semestre") ? parseInt(searchParams.get("semestre")!, 10) : undefined;
    const agencyId = searchParams.get("agencyId")?.trim() || session.agencyId;

    if (!["jour", "mois", "semestre", "annee"].includes(period)) {
      return NextResponse.json({ error: "Période invalide" }, { status: 400 });
    }

    const { start, end } = getDateRange(period, dateStr, month, semestre);
    const agencyFilter = agencyId ? { agencyId } : {};

    const [
      transfertsCreés,
      transfertsRetirés,
      colisCréés,
      colisRetirés,
      mouvementsCaisse,
    ] = await Promise.all([
      prisma.transfert.aggregate({
        where: {
          ...agencyFilter,
          createdAt: { gte: start, lte: end },
          status: { in: ["EMIS", "DISPONIBLE", "RETIRE"] },
        },
        _count: { id: true },
        _sum: { amount: true, fee: true, totalPaid: true },
      }),
      prisma.transfert.aggregate({
        where: {
          ...agencyFilter,
          withdrawnAt: { gte: start, lte: end },
          status: "RETIRE",
        },
        _count: { id: true },
        _sum: { amount: true, withdrawAmount: true },
      }),
      prisma.colis.aggregate({
        where: {
          ...agencyFilter,
          createdAt: { gte: start, lte: end },
        },
        _count: { id: true },
        _sum: { weight: true, fee: true },
      }),
      prisma.colis.aggregate({
        where: {
          ...agencyFilter,
          withdrawnAt: { gte: start, lte: end },
          status: "RETIRE",
        },
        _count: { id: true },
      }),
      prisma.cashMovement.groupBy({
        by: ["type"],
        where: {
          createdAt: { gte: start, lte: end },
          ...(agencyId ? { cashBox: { agencyId } } : {}),
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    const agences = await prisma.agency.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
    });

    return NextResponse.json({
      period,
      dateRange: { start: start.toISOString(), end: end.toISOString() },
      agencyId: agencyId || null,
      transfertsCreés: {
        count: transfertsCreés._count.id,
        amountSum: transfertsCreés._sum.amount ?? 0,
        feeSum: transfertsCreés._sum.fee ?? 0,
        totalPaidSum: transfertsCreés._sum.totalPaid ?? 0,
      },
      transfertsRetirés: {
        count: transfertsRetirés._count.id,
        amountSum: transfertsRetirés._sum.amount ?? 0,
        withdrawAmountSum: transfertsRetirés._sum.withdrawAmount ?? 0,
      },
      colisCréés: {
        count: colisCréés._count.id,
        weightSum: colisCréés._sum.weight ?? 0,
        feeSum: colisCréés._sum.fee ?? 0,
      },
      colisRetirés: {
        count: colisRetirés._count.id,
      },
      mouvementsCaisse: mouvementsCaisse.map((m) => ({
        type: m.type,
        count: m._count.id,
        amountSum: m._sum.amount ?? 0,
      })),
      agences,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
