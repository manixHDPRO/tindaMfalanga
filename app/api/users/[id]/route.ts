import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { triggerBackupSync } from "@/lib/supabase-backup";
import { z } from "zod";

const schema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(["ADMIN", "SUPERVISEUR", "CAISSIER", "COMPTABLE", "AUDITEUR"]).optional(),
  agencyId: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN" && session.role !== "SUPERVISEUR") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const data = schema.parse(body);

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
    }

    const canEditRights = session.role === "ADMIN";
    if (!canEditRights && (data.role !== undefined || data.agencyId !== undefined)) {
      return NextResponse.json({ error: "Seul l'administrateur peut modifier les droits" }, { status: 403 });
    }

    if (data.isActive !== undefined) {
      if (user.id === session.id) {
        return NextResponse.json({ error: "Vous ne pouvez pas vous bloquer vous-même" }, { status: 400 });
      }
      if (user.role === "ADMIN" && session.role !== "ADMIN") {
        return NextResponse.json({ error: "Seul un admin peut bloquer un administrateur" }, { status: 403 });
      }
    }

    if (data.role !== undefined && user.id === session.id && data.role !== "ADMIN") {
      return NextResponse.json({ error: "Vous ne pouvez pas retirer votre propre rôle Admin" }, { status: 400 });
    }

    const updateData: { isActive?: boolean; role?: string; agencyId?: string | null } = {};
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.agencyId !== undefined) updateData.agencyId = data.agencyId || null;

    await prisma.user.update({
      where: { id },
      data: updateData,
      include: { agency: { select: { name: true } } },
    });

    const auditActions: string[] = [];
    if (data.isActive !== undefined) auditActions.push(data.isActive ? "déblocage" : "blocage");
    if (data.role !== undefined) auditActions.push(`rôle → ${data.role}`);
    if (data.agencyId !== undefined) auditActions.push("agence modifiée");

    await logAudit(
      data.role !== undefined || data.agencyId !== undefined ? "USER_MODIFICATION" : data.isActive ? "USER_DEBLOCAGE" : "USER_BLOCAGE",
      "User",
      id,
      {
        details: `${user.name} (${user.email})${auditActions.length ? ` : ${auditActions.join(", ")}` : ""}`,
        userId: session.id,
        req,
      }
    );

    triggerBackupSync();
    return NextResponse.json({
      success: true,
      isActive: data.isActive ?? user.isActive,
      role: data.role ?? user.role,
      agencyId: data.agencyId !== undefined ? data.agencyId : user.agencyId,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
