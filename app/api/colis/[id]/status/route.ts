import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sendNotification, templates } from "@/lib/notifications";
import { getNotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";

const validStatuses = [
  "EN_TRANSIT",
  "ARRIVE",
  "PRET_A_RETIRER",
  "RETIRE",
  "INCIDENT",
];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const { status } = (await req.json()) as { status: string };

    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const colis = await prisma.colis.findUniqueOrThrow({
      where: { id },
      include: { expediteur: true, destinataire: true, agency: true },
    });

    const updateData: Record<string, unknown> = { status };

    if (status === "ARRIVE" || status === "PRET_A_RETIRER") {
      updateData.arrivedAt = colis.arrivedAt || new Date();
    }
    if (status === "RETIRE") {
      updateData.withdrawnAt = new Date();
    }

    await prisma.colis.update({
      where: { id },
      data: updateData,
    });

    const channel = await getNotificationChannel();
    if (status === "ARRIVE" || status === "PRET_A_RETIRER") {
      await sendNotification({
        type: "COLIS_ARRIVE",
        recipient: colis.destinataire.phone,
        channel,
        content: templates.colisArrive(
          colis.destinataire.firstName,
          colis.trackingCode,
          colis.agency.name
        ),
        reference: colis.trackingCode,
        colisId: colis.id,
      });
    }

    if (status === "RETIRE") {
      await prisma.client.update({
        where: { id: colis.destinataireId },
        data: { isVerified: true },
      });
      const destinataireNom = `${colis.destinataire.firstName} ${colis.destinataire.lastName}`;
      await sendNotification({
        type: "COLIS_RETIRE_EXPEDITEUR",
        recipient: colis.expediteur.phone,
        channel,
        content: templates.colisRetireExpediteur(
          colis.expediteur.firstName,
          colis.trackingCode,
          destinataireNom
        ),
        reference: colis.trackingCode,
        colisId: colis.id,
      });
    }

    await logAudit("COLIS_MAJ_STATUT", "Colis", id, {
      details: `${colis.trackingCode} → ${status}`,
      userId: session.id,
      req,
    });

    triggerBackupSync();
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
