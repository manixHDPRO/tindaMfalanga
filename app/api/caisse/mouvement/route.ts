import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  cashBoxId: z.string(),
  type: z.enum(["ENTREE", "SORTIE", "ALIMENTATION", "RETRAIT"]),
  amount: z.number().positive(),
  reason: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const data = schema.parse(body);

    const cashBox = await prisma.cashBox.findUniqueOrThrow({
      where: { id: data.cashBoxId },
    });

    if (cashBox.status !== "OUVERTE") {
      return NextResponse.json({ error: "Caisse fermée" }, { status: 400 });
    }

    let newAmount = cashBox.currentAmount;
    if (data.type === "ENTREE" || data.type === "ALIMENTATION") {
      newAmount += data.amount;
    } else {
      newAmount -= data.amount;
      if (newAmount < 0) {
        return NextResponse.json({ error: "Solde insuffisant" }, { status: 400 });
      }
    }

    const [, movement] = await prisma.$transaction([
      prisma.cashBox.update({
        where: { id: data.cashBoxId },
        data: { currentAmount: newAmount },
      }),
      prisma.cashMovement.create({
        data: {
          cashBoxId: data.cashBoxId,
          type: data.type,
          amount: data.amount,
          reason: data.reason,
        },
      }),
    ]);

    await logAudit("CAISSE_MOUVEMENT", "CashMovement", movement.id, {
      details: `${data.type} ${data.amount} - ${data.reason}`,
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
