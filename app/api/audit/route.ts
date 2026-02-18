import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, hasRole } from "@/lib/auth";

const DEFAULT_PAGE_SIZE = 25;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const ACTIONS = [
  "CONNEXION",
  "TRANSFERT_CREATION",
  "TRANSFERT_RETRAIT",
  "TRANSFERT_SUPPRESSION",
  "CAISSE_FERMETURE",
  "COLIS_CREATION",
  "COLIS_MAJ_STATUT",
  "CLIENT_CREATION",
  "AGENCE_CREATION",
  "USER_CREATION",
  "TAUX_MAJ",
  "CAISSE_OUVERTURE",
  "CAISSE_MOUVEMENT",
];
const ENTITIES = ["User", "Transfert", "Colis", "Client", "Agency", "ExchangeRate", "CashBox", "CashMovement"];

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    if (!hasRole(session, ["ADMIN", "AUDITEUR"])) {
      return NextResponse.json({ error: "Accès réservé aux administrateurs et auditeurs" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    let pageSize = parseInt(searchParams.get("pageSize") || String(DEFAULT_PAGE_SIZE), 10);
    if (!PAGE_SIZE_OPTIONS.includes(pageSize)) pageSize = DEFAULT_PAGE_SIZE;
    const action = searchParams.get("action")?.trim() || undefined;
    const entity = searchParams.get("entity")?.trim() || undefined;
    const from = searchParams.get("from")?.trim() || undefined;
    const to = searchParams.get("to")?.trim() || undefined;

    const where: Record<string, unknown> = {};
    if (action && ACTIONS.includes(action)) where.action = action;
    if (entity && ENTITIES.includes(entity)) where.entity = entity;
    if (from || to) {
      where.createdAt = {};
      if (from) (where.createdAt as Record<string, Date>).gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, Date>).lte = toDate;
      }
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { name: true, email: true, role: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return NextResponse.json({
      logs,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
