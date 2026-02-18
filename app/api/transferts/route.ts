import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { z } from "zod";
import { generateReference, generateSecretCode } from "@/lib/utils";
import { sendNotification, templates } from "@/lib/notifications";
import { getNotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";

const schema = z.object({
  expediteurId: z.string(),
  beneficiaireId: z.string(),
  amount: z.number().positive(),
  fee: z.number().min(0),
  currency: z.string().default("CDF"),
  agencyId: z.string(),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const data = schema.parse(body);

    const [expediteur, beneficiaire, agency] = await Promise.all([
      prisma.client.findUniqueOrThrow({ where: { id: data.expediteurId } }),
      prisma.client.findUniqueOrThrow({ where: { id: data.beneficiaireId } }),
      prisma.agency.findUniqueOrThrow({ where: { id: data.agencyId } }),
    ]);

    const agencyIdForBox = data.agencyId || session.agencyId;
    if (!agencyIdForBox) {
      return NextResponse.json({ error: "Sélectionnez une agence pour ce transfert" }, { status: 400 });
    }
    const openCashBox = await prisma.cashBox.findFirst({
      where: { agencyId: agencyIdForBox, status: "OUVERTE" },
    });
    if (!openCashBox) {
      return NextResponse.json(
        { error: "Ouvrez une caisse avant de créer un transfert (menu Caisse)" },
        { status: 400 }
      );
    }

    const reference = generateReference("TRF");
    const secretCode = generateSecretCode();
    const totalPaid = data.amount + data.fee;

    const transfert = await prisma.$transaction(async (tx) => {
      const t = await tx.transfert.create({
        data: {
          reference,
          expediteurId: data.expediteurId,
          beneficiaireId: data.beneficiaireId,
          amount: data.amount,
          fee: data.fee,
          totalPaid,
          currency: data.currency,
          status: "EMIS",
          secretCode,
          agencyId: data.agencyId,
          agentId: session.id,
          cashBoxId: openCashBox.id,
          notes: data.notes,
        },
        include: { expediteur: true, beneficiaire: true, agency: true },
      });
      await tx.cashBox.update({
        where: { id: openCashBox.id },
        data: { currentAmount: { increment: totalPaid } },
      });
      await tx.cashMovement.create({
        data: {
          cashBoxId: openCashBox.id,
          type: "TRANSFERT_ENVOI",
          amount: totalPaid,
          reason: `Transfert ${reference} - ${expediteur.firstName} → ${beneficiaire.firstName}`,
          reference,
          transfertId: t.id,
        },
      });
      return t;
    });

    const amountStr = data.amount.toLocaleString("fr-FR");
    const channel = await getNotificationChannel();
    await sendNotification({
      type: "TRANSFERT_CREE_BENEFICIAIRE",
      recipient: beneficiaire.phone,
      channel,
      content: templates.transfertCreeBeneficiaire(
        beneficiaire.firstName,
        reference,
        amountStr,
        data.currency,
        agency.name,
        secretCode
      ),
      reference,
      transfertId: transfert.id,
    });

    await prisma.client.updateMany({
      where: { id: { in: [data.expediteurId, data.beneficiaireId] } },
      data: { isVerified: true },
    });

    await logAudit("TRANSFERT_CREATION", "Transfert", transfert.id, {
      details: `${reference} - ${amountStr} ${data.currency} (${expediteur.firstName} → ${beneficiaire.firstName})`,
      userId: session.id,
      req,
    });

    triggerBackupSync();
    return NextResponse.json(transfert);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
