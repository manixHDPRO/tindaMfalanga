import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { sendNotification, templates } from "@/lib/notifications";
import { getNotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const secretCodeFromClient = body.secretCode?.trim();
    const withdrawCurrency = body.withdrawCurrency?.trim();
    const withdrawAmount = typeof body.withdrawAmount === "number" ? body.withdrawAmount : null;
    const exchangeRateAtWithdrawal = typeof body.exchangeRateAtWithdrawal === "number" ? body.exchangeRateAtWithdrawal : null;

    const transfert = await prisma.transfert.findUniqueOrThrow({
      where: { id },
      include: { expediteur: true, beneficiaire: true, agency: true },
    });

    if (transfert.status !== "EMIS" && transfert.status !== "DISPONIBLE") {
      return NextResponse.json(
        { error: "Ce transfert n'est plus disponible au retrait" },
        { status: 400 }
      );
    }

    if (transfert.secretCode) {
      const secretToVerify = secretCodeFromClient ?? "";
      if (transfert.secretCode !== secretToVerify) {
        return NextResponse.json(
          { error: "Code secret incorrect" },
          { status: 400 }
        );
      }
    }

    const amountCdf =
      withdrawAmount != null && exchangeRateAtWithdrawal != null && withdrawCurrency && withdrawCurrency !== "CDF"
        ? withdrawAmount * exchangeRateAtWithdrawal
        : (withdrawAmount ?? transfert.amount);

    const updateData: Record<string, unknown> = {
      status: "RETIRE",
      withdrawnAt: new Date(),
    };
    if (withdrawCurrency) updateData.withdrawCurrency = withdrawCurrency;
    if (withdrawAmount != null) updateData.withdrawAmount = withdrawAmount;
    if (exchangeRateAtWithdrawal != null) updateData.exchangeRateAtWithdrawal = exchangeRateAtWithdrawal;

    if (!session.agencyId) {
      return NextResponse.json({ error: "Vous devez être affecté à une agence pour effectuer un retrait" }, { status: 400 });
    }
    const openCashBox = await prisma.cashBox.findFirst({
      where: { agencyId: session.agencyId, status: "OUVERTE" },
    });
    if (!openCashBox) {
      return NextResponse.json(
        { error: "Ouvrez une caisse avant d'effectuer un retrait (menu Caisse)" },
        { status: 400 }
      );
    }
    if (openCashBox.currentAmount < amountCdf) {
      return NextResponse.json(
        { error: `Solde caisse insuffisant (${openCashBox.currentAmount} CDF). Alimentez la caisse.` },
        { status: 400 }
      );
    }
    await prisma.$transaction([
      prisma.cashBox.update({
        where: { id: openCashBox.id },
        data: { currentAmount: { decrement: amountCdf } },
      }),
      prisma.cashMovement.create({
        data: {
          cashBoxId: openCashBox.id,
          type: "TRANSFERT_RETRAIT",
          amount: amountCdf,
          reason: `Retrait ${transfert.reference} - ${transfert.beneficiaire.firstName} ${transfert.beneficiaire.lastName}`,
          reference: transfert.reference,
          transfertId: id,
        },
      }),
    ]);

    await prisma.transfert.update({
      where: { id },
      data: updateData,
    });

    await prisma.client.update({
      where: { id: transfert.beneficiaireId },
      data: { isVerified: true },
    });

    await logAudit("TRANSFERT_RETRAIT", "Transfert", id, {
      details: `${transfert.reference} - retiré par ${transfert.beneficiaire.firstName} ${transfert.beneficiaire.lastName}` + (withdrawCurrency ? ` (${withdrawAmount} ${withdrawCurrency})` : ""),
      userId: session.id,
      req,
    });

    const amountStr = transfert.amount.toLocaleString("fr-FR");
    const beneficiaireNom = `${transfert.beneficiaire.firstName} ${transfert.beneficiaire.lastName}`;
    const channel = await getNotificationChannel();
    await sendNotification({
      type: "TRANSFERT_RETIRE_EXPEDITEUR",
      recipient: transfert.expediteur.phone,
      channel,
      content: templates.transfertRetireExpediteur(
        transfert.expediteur.firstName,
        transfert.reference,
        amountStr,
        transfert.currency,
        beneficiaireNom
      ),
      reference: transfert.reference,
      transfertId: transfert.id,
    });

    triggerBackupSync();
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
