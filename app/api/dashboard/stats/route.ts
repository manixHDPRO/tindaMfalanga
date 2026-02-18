import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const TRANSFERT_STATUSES = ["EMIS", "DISPONIBLE", "RETIRE"] as const;

const MAX_TRANSFERTS_7D = 500;
const MAX_COLIS_7D = 200;
const MAX_TRANSFERTS_6M = 1000;
const MAX_COLIS_6M = 500;

export async function GET() {
  try {
    const session = await requireAuth();
    const agencyFilter = session.agencyId ? { agencyId: session.agencyId } : {};

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(todayStart);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

    const days: { date: string; label: string; ca: number; transferts: number; colis: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      days.push({
        date: d.toISOString().split("T")[0],
        label: d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }),
        ca: 0,
        transferts: 0,
        colis: 0,
      });
    }

    const [transferts7d, colis7d, transferts6m, colis6m, todayStats] = await Promise.all([
      prisma.transfert.findMany({
        where: {
          ...agencyFilter,
          createdAt: { gte: sevenDaysAgo },
          status: { in: [...TRANSFERT_STATUSES] },
        },
        select: { createdAt: true, amount: true, fee: true },
        take: MAX_TRANSFERTS_7D,
        orderBy: { createdAt: "desc" },
      }),
      prisma.colis.findMany({
        where: { ...agencyFilter, createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true },
        take: MAX_COLIS_7D,
        orderBy: { createdAt: "desc" },
      }),
      prisma.transfert.findMany({
        where: {
          ...agencyFilter,
          createdAt: { gte: sixMonthsAgo },
          status: { in: [...TRANSFERT_STATUSES] },
        },
        select: { createdAt: true, totalPaid: true },
        take: MAX_TRANSFERTS_6M,
        orderBy: { createdAt: "desc" },
      }),
      prisma.colis.findMany({
        where: { ...agencyFilter, createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
        take: MAX_COLIS_6M,
        orderBy: { createdAt: "desc" },
      }),
      prisma.transfert.aggregate({
        where: {
          ...agencyFilter,
          createdAt: { gte: todayStart },
          status: { in: [...TRANSFERT_STATUSES] },
        },
        _count: { id: true },
        _sum: { amount: true, fee: true },
      }),
    ]);

    const dayMap = new Map(days.map((d) => [d.date, d]));
    for (const t of transferts7d) {
      const dateKey = t.createdAt.toISOString().split("T")[0];
      const day = dayMap.get(dateKey);
      if (day) {
        day.transferts += 1;
        day.ca += t.amount + t.fee;
      }
    }
    for (const c of colis7d) {
      const dateKey = c.createdAt.toISOString().split("T")[0];
      const day = dayMap.get(dateKey);
      if (day) day.colis += 1;
    }

    const monthsLabels = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
    const transfertMonthMap = new Map<string, { count: number; ca: number }>();
    const colisMonthMap = new Map<string, number>();
    for (const t of transferts6m) {
      const key = `${t.createdAt.getFullYear()}-${String(t.createdAt.getMonth() + 1).padStart(2, "0")}`;
      const cur = transfertMonthMap.get(key) ?? { count: 0, ca: 0 };
      cur.count += 1;
      cur.ca += t.totalPaid ?? 0;
      transfertMonthMap.set(key, cur);
    }
    for (const c of colis6m) {
      const key = `${c.createdAt.getFullYear()}-${String(c.createdAt.getMonth() + 1).padStart(2, "0")}`;
      colisMonthMap.set(key, (colisMonthMap.get(key) ?? 0) + 1);
    }

    const monthsData: { label: string; transferts: number; colis: number; ca: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(sixMonthsAgo);
      d.setMonth(d.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const tfInMonth = transfertMonthMap.get(key);
      const colisInMonth = colisMonthMap.get(key);
      monthsData.push({
        label: `${monthsLabels[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
        transferts: tfInMonth?.count ?? 0,
        colis: colisInMonth ?? 0,
        ca: tfInMonth?.ca ?? 0,
      });
    }

    const [
      transfertsRetiresToday,
      colisCreesToday,
      colisRetiresToday,
    ] = await Promise.all([
      prisma.transfert.count({
        where: {
          ...agencyFilter,
          withdrawnAt: { gte: todayStart },
          status: "RETIRE",
        },
      }),
      prisma.colis.count({
        where: { ...agencyFilter, createdAt: { gte: todayStart } },
      }),
      prisma.colis.count({
        where: {
          ...agencyFilter,
          withdrawnAt: { gte: todayStart },
          status: "RETIRE",
        },
      }),
    ]);

    return NextResponse.json({
      chart7days: days,
      chart6months: monthsData,
      todayBreakdown: {
        transfertsCrees: todayStats._count.id,
        transfertsRetires: transfertsRetiresToday,
        colisCrees: colisCreesToday,
        colisRetires: colisRetiresToday,
      },
      todayCa: (todayStats._sum.amount ?? 0) + (todayStats._sum.fee ?? 0),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
