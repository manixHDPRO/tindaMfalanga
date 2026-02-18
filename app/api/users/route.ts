import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth();
    const users = await prisma.user.findMany({
      include: { agency: { select: { name: true } } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(
      users.map(({ password: _, ...u }) => u)
    );
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "SUPERVISEUR", "CAISSIER", "COMPTABLE", "AUDITEUR"]),
  agencyId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN" && session.role !== "SUPERVISEUR") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await req.json();
    const data = schema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });
    if (existing) {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 400 });
    }

    const hashed = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        password: hashed,
        role: data.role,
        agencyId: data.agencyId,
      },
      include: { agency: { select: { name: true } } },
    });

    await logAudit("USER_CREATION", "User", user.id, {
      details: `${user.name} (${user.email}) - ${user.role}`,
      userId: session.id,
      req,
    });

    const { password: _, ...result } = user;
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
