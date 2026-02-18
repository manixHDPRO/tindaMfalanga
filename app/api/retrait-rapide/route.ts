import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code")?.trim().toUpperCase();
    if (!code || code.length < 4) {
      return NextResponse.json({ error: "Code trop court" }, { status: 400 });
    }

    const agencyFilter = session.agencyId ? { agencyId: session.agencyId } : {};
    const isNumericCode = /^\d{6}$/.test(code);

    const transfert = await prisma.transfert.findFirst({
      where: {
        ...agencyFilter,
        status: { in: ["EMIS", "DISPONIBLE"] },
        OR: [
          { reference: code },
          { reference: { contains: code } },
          ...(isNumericCode ? [{ secretCode: code }] : []),
        ],
      },
      include: { expediteur: true, beneficiaire: true, agency: true },
    });

    if (transfert) {
      return NextResponse.json({
        type: "transfert",
        data: {
          id: transfert.id,
          reference: transfert.reference,
          amount: transfert.amount,
          currency: transfert.currency,
          status: transfert.status,
          beneficiaire: {
            firstName: transfert.beneficiaire.firstName,
            lastName: transfert.beneficiaire.lastName,
            phone: transfert.beneficiaire.phone,
          },
          expediteur: {
            firstName: transfert.expediteur.firstName,
            lastName: transfert.expediteur.lastName,
          },
          agency: { name: transfert.agency.name },
        },
      });
    }

    const colis = await prisma.colis.findFirst({
      where: {
        ...agencyFilter,
        status: { in: ["ARRIVE", "PRET_A_RETIRER"] },
        OR: [
          { trackingCode: code },
          { trackingCode: { contains: code } },
        ],
      },
      include: { expediteur: true, destinataire: true, agency: true },
    });

    if (colis) {
      return NextResponse.json({
        type: "colis",
        data: {
          id: colis.id,
          trackingCode: colis.trackingCode,
          weight: colis.weight,
          fee: colis.fee,
          status: colis.status,
          destinataire: {
            firstName: colis.destinataire.firstName,
            lastName: colis.destinataire.lastName,
            phone: colis.destinataire.phone,
          },
          expediteur: {
            firstName: colis.expediteur.firstName,
            lastName: colis.expediteur.lastName,
          },
          agency: { name: colis.agency.name },
        },
      });
    }

    return NextResponse.json({ error: "Aucun transfert ou colis trouvé pour ce code" }, { status: 404 });
  } catch (e) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
