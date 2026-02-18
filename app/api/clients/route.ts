import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

/** Liste clients pour select (modales nouvel transfert/colis) */
export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const agencyId = searchParams.get("agencyId");
    const hasPageParam = searchParams.has("page") || searchParams.has("limit");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
    const search = searchParams.get("search")?.trim();

    const whereBase = session.agencyId
      ? { agencyId: session.agencyId, isBlocked: false }
      : agencyId
        ? { agencyId, isBlocked: false }
        : { isBlocked: false };

    const where: Prisma.ClientWhereInput = search
      ? {
          ...whereBase,
          OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { idNumber: { contains: search, mode: "insensitive" } },
          ],
        }
      : whereBase;

    // Compat: les modales existantes attendent un tableau simple.
    if (!hasPageParam && !search) {
      const clients = await prisma.client.findMany({
        where,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        take: 200,
        select: { id: true, firstName: true, lastName: true, phone: true },
      });
      return NextResponse.json(clients);
    }

    const skip = (page - 1) * limit;

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        skip,
        take: limit,
        select: { id: true, firstName: true, lastName: true, phone: true },
      }),
      prisma.client.count({ where }),
    ]);

    return NextResponse.json({
      data: clients,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal("")),
  idType: z.string().min(1),
  idNumber: z.string().min(1),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().default("RDC"),
  agencyId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const data = schema.parse(body);

    const client = await prisma.client.create({
      data: {
        ...data,
        email: data.email || undefined,
      },
    });

    await logAudit("CLIENT_CREATION", "Client", client.id, {
      details: `${client.firstName} ${client.lastName} (${client.phone})`,
      userId: session.id,
      req,
    });

    triggerBackupSync();
    return NextResponse.json(client);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
