import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth();
    const tariffs = await prisma.tariff.findMany({
      where: { isActive: true },
      include: { agency: { select: { name: true } } },
    });
    return NextResponse.json(tariffs);
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}
