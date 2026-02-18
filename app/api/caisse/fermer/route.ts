import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  cashBoxId: z.string(),
  actualCount: z.number().min(0),
  discrepancyNote: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const data = schema.parse(body);

    const cashBox = await prisma.cashBox.findUniqueOrThrow({
      where: { id: data.cashBoxId },
      include: { user: true },
    });

    if (cashBox.status !== "OUVERTE") {
      return NextResponse.json({ error: "Cette caisse est déjà fermée" }, { status: 400 });
    }

    if (session.role !== "ADMIN" && session.role !== "SUPERVISEUR") {
      return NextResponse.json({ error: "Seuls l'Admin et le Superviseur peuvent fermer une caisse" }, { status: 403 });
    }

    const discrepancy = data.actualCount - cashBox.currentAmount;

    await prisma.cashBox.update({
      where: { id: data.cashBoxId },
      data: {
        status: "FERMEE",
        closedAt: new Date(),
        closedAmount: data.actualCount,
        discrepancyAmount: discrepancy !== 0 ? discrepancy : null,
        discrepancyNote: data.discrepancyNote || null,
      },
    });

    await logAudit("CAISSE_FERMETURE", "CashBox", data.cashBoxId, {
      details: `${cashBox.code} - Théorique: ${cashBox.currentAmount} | Compté: ${data.actualCount} | Écart: ${discrepancy}`,
      userId: session.id,
      req,
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
