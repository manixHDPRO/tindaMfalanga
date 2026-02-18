import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth();
    const agencies = await prisma.agency.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(agencies);
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}

const schema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
  country: z.string().default("RDC"),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN" && session.role !== "SUPERVISEUR") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await req.json();
    const data = schema.parse(body);

    const existing = await prisma.agency.findUnique({
      where: { code: data.code },
    });
    if (existing) {
      return NextResponse.json({ error: "Ce code d'agence existe déjà" }, { status: 400 });
    }

    const agency = await prisma.agency.create({
      data: {
        ...data,
        email: data.email || undefined,
      },
    });

    await logAudit("AGENCE_CREATION", "Agency", agency.id, {
      details: `${agency.name} (${agency.code})`,
      userId: session.id,
      req,
    });

    return NextResponse.json(agency);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
