import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { z } from "zod";
import { generateReference } from "@/lib/utils";

const schema = z.object({
  openAmount: z.number().min(0),
  userId: z.string(),
  agencyId: z.string(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN" && session.role !== "SUPERVISEUR") {
      return NextResponse.json({ error: "Seuls l'Admin et le Superviseur peuvent ouvrir une caisse" }, { status: 403 });
    }
    const body = await req.json();
    const data = schema.parse(body);

    const canOpenForAgency =
      session.agencyId === data.agencyId ||
      session.role === "ADMIN" ||
      session.role === "SUPERVISEUR";
    if (!canOpenForAgency) {
      return NextResponse.json({ error: "Vous ne pouvez ouvrir une caisse que pour votre agence" }, { status: 403 });
    }

    const existing = await prisma.cashBox.findFirst({
      where: { agencyId: data.agencyId, status: "OUVERTE" },
    });
    if (existing) {
      return NextResponse.json({ error: "Votre agence a déjà une caisse ouverte" }, { status: 400 });
    }

    const code = generateReference("CB");
    const cashBox = await prisma.cashBox.create({
      data: {
        code,
        userId: session.id,
        agencyId: data.agencyId,
        openAmount: data.openAmount,
        currentAmount: data.openAmount,
        status: "OUVERTE",
        openedAt: new Date(),
      },
    });

    await logAudit("CAISSE_OUVERTURE", "CashBox", cashBox.id, {
      details: `${code} - ${data.openAmount} CDF`,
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
