import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, hasRole } from "@/lib/auth";
import { sendNotification, templates } from "@/lib/notifications";
import { getNotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    if (!hasRole(session, ["ADMIN"])) {
      return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });
    }

    const { id } = await params;

    const transfert = await prisma.transfert.findUnique({
      where: { id },
      include: { beneficiaire: true },
    });
    if (!transfert) {
      return NextResponse.json({ error: "Transfert introuvable" }, { status: 404 });
    }

    const channel = await getNotificationChannel();
    await sendNotification({
      type: "TRANSFERT_ANNULE",
      recipient: transfert.beneficiaire.phone,
      channel,
      content: templates.transfertAnnule(
        transfert.beneficiaire.firstName,
        transfert.reference
      ),
      reference: transfert.reference,
      transfertId: transfert.id,
    });

    await prisma.$transaction([
      prisma.notification.deleteMany({ where: { transfertId: id } }),
      prisma.transfert.delete({ where: { id } }),
    ]);

    await logAudit("TRANSFERT_SUPPRESSION", "Transfert", id, {
      details: `${transfert.reference} - supprimé par Admin`,
      userId: session.id,
      req,
    });

    triggerBackupSync();
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
