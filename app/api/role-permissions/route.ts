import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { triggerBackupSync } from "@/lib/supabase-backup";
import { ROLES, PERMISSION_CODES, DEFAULT_ROLE_PERMISSIONS } from "@/lib/permissions";
import { z } from "zod";

/** GET : liste des permissions par rôle (pour l'interface Admin) */
export async function GET() {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Réservé à l'administrateur" }, { status: 403 });
    }

    const allPerms = await prisma.rolePermission.findMany({
      select: { role: true, permissionCode: true },
    });

    const byRole: Record<string, string[]> = {};
    for (const r of ROLES) {
      const fromDb = allPerms.filter((p) => p.role === r).map((p) => p.permissionCode);
      byRole[r] = fromDb.length > 0 ? fromDb : DEFAULT_ROLE_PERMISSIONS[r];
    }

    return NextResponse.json({
      byRole,
      permissions: Object.entries(PERMISSION_CODES).map(([k, v]) => ({ code: v, key: k })),
    });
  } catch {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
}

const updateSchema = z.object({
  role: z.enum(["ADMIN", "SUPERVISEUR", "CAISSIER", "COMPTABLE", "AUDITEUR"]),
  permissionCodes: z.array(z.string()),
});

/** PUT : mettre à jour les permissions d'un rôle */
export async function PUT(req: Request) {
  try {
    const session = await requireAuth();
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Réservé à l'administrateur" }, { status: 403 });
    }

    const body = await req.json();
    const { role, permissionCodes } = updateSchema.parse(body);

    const validCodes = Object.values(PERMISSION_CODES);
    const toSave = permissionCodes.filter((c) => validCodes.includes(c));

    await prisma.rolePermission.deleteMany({ where: { role } });
    if (toSave.length > 0) {
      await prisma.rolePermission.createMany({
        data: toSave.map((permissionCode) => ({ role, permissionCode })),
      });
    }

    triggerBackupSync();
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
