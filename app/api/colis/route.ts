import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { z } from "zod";
import { sendNotification, templates } from "@/lib/notifications";
import { getNotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";

function generateTrackingCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "COL-";
  for (let i = 0; i < 10; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

const schema = z.object({
  expediteurId: z.string(),
  destinataireId: z.string(),
  weight: z.number().positive(),
  fee: z.number().min(0),
  agencyId: z.string(),
  nature: z.string().optional(),
  declaredValue: z.number().optional(),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const data = schema.parse(body);

    const [expediteur, destinataire, agency] = await Promise.all([
      prisma.client.findUniqueOrThrow({ where: { id: data.expediteurId } }),
      prisma.client.findUniqueOrThrow({ where: { id: data.destinataireId } }),
      prisma.agency.findUniqueOrThrow({ where: { id: data.agencyId } }),
    ]);

    const agencyIdForBox = data.agencyId || session.agencyId;
    if (!agencyIdForBox) {
      return NextResponse.json({ error: "Sélectionnez une agence pour ce colis" }, { status: 400 });
    }
    const openCashBox = await prisma.cashBox.findFirst({
      where: { agencyId: agencyIdForBox, status: "OUVERTE" },
    });
    if (!openCashBox) {
      return NextResponse.json(
        { error: "Ouvrez une caisse avant d'enregistrer un colis (menu Caisse)" },
        { status: 400 }
      );
    }

    let trackingCode = generateTrackingCode();
    while (await prisma.colis.findUnique({ where: { trackingCode } })) {
      trackingCode = generateTrackingCode();
    }

    const colis = await prisma.$transaction(async (tx) => {
      const c = await tx.colis.create({
        data: {
          trackingCode,
          expediteurId: data.expediteurId,
          destinataireId: data.destinataireId,
          weight: data.weight,
          fee: data.fee,
          agencyId: data.agencyId,
          agentId: session.id,
          nature: data.nature,
          declaredValue: data.declaredValue,
          notes: data.notes,
        },
        include: { expediteur: true, destinataire: true, agency: true },
      });
      await tx.cashBox.update({
        where: { id: openCashBox.id },
        data: { currentAmount: { increment: data.fee } },
      });
      await tx.cashMovement.create({
        data: {
          cashBoxId: openCashBox.id,
          type: "COLIS",
          amount: data.fee,
          reason: `Colis ${trackingCode} - ${expediteur.firstName} → ${destinataire.firstName}`,
          reference: trackingCode,
          colisId: c.id,
        },
      });
      return c;
    });

    const channel = await getNotificationChannel();
    await sendNotification({
      type: "COLIS_ENREGISTRE_DESTINATAIRE",
      recipient: destinataire.phone,
      channel,
      content: templates.colisEnregistreDestinataire(destinataire.firstName, trackingCode, agency.name),
      reference: trackingCode,
      colisId: colis.id,
    });

    await prisma.client.updateMany({
      where: { id: { in: [data.expediteurId, data.destinataireId] } },
      data: { isVerified: true },
    });

    await logAudit("COLIS_CREATION", "Colis", colis.id, {
      details: `${trackingCode} - ${expediteur.firstName} → ${destinataire.firstName}`,
      userId: session.id,
      req,
    });

    triggerBackupSync();
    return NextResponse.json(colis);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
