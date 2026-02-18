import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, hasRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const SUPPORTED_CURRENCIES = ["USD", "ZAR", "EUR", "CDF"];

export async function GET() {
  try {
    await requireAuth();
    const rates = await prisma.exchangeRate.findMany();
    const map: Record<string, number> = { CDF: 1 };
    rates.forEach((r) => {
      map[r.currency] = r.rateToCdf;
    });
    return NextResponse.json(map);
  } catch {
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    if (!hasRole(session, ["ADMIN", "SUPERVISEUR"])) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = (await req.json()) as { currency: string; rateToCdf: number };
    const { currency, rateToCdf } = body;
    if (!currency || !SUPPORTED_CURRENCIES.includes(currency) || currency === "CDF") {
      return NextResponse.json({ error: "Devise invalide" }, { status: 400 });
    }
    if (typeof rateToCdf !== "number" || rateToCdf <= 0) {
      return NextResponse.json({ error: "Taux invalide" }, { status: 400 });
    }
    const rate = await prisma.exchangeRate.upsert({
      where: { currency },
      update: { rateToCdf },
      create: { currency, rateToCdf },
    });

    await logAudit("TAUX_MAJ", "ExchangeRate", rate.id, {
      details: `1 ${currency} = ${rateToCdf} CDF`,
      userId: session.id,
      req,
    });

    return NextResponse.json(rate);
  } catch {
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}
