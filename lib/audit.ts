import { prisma } from "./prisma";

function getClientIp(req?: Request): string | null {
  if (!req) return null;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return req.headers.get("x-real-ip") || null;
}

export async function logAudit(
  action: string,
  entity: string,
  entityId: string,
  options?: {
    details?: string;
    userId?: string | null;
    req?: Request;
  }
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: options?.userId ?? null,
        action,
        entity,
        entityId,
        details: options?.details ?? null,
        ipAddress: options?.req ? getClientIp(options.req) ?? null : null,
      },
    });
  } catch (e) {
    console.error("[Audit] Erreur:", e);
  }
}
