import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const agencyIdParam = searchParams.get("agencyId")?.trim();
    const agencyId =
      agencyIdParam && (session.role === "ADMIN" || session.role === "SUPERVISEUR")
        ? agencyIdParam
        : session.agencyId;
    if (!agencyId) {
      return NextResponse.json({ hasOpenBox: false });
    }
    const openBox = await prisma.cashBox.findFirst({
      where: { agencyId, status: "OUVERTE" },
    });
    return NextResponse.json({ hasOpenBox: !!openBox });
  } catch {
    return NextResponse.json({ hasOpenBox: false });
  }
}
