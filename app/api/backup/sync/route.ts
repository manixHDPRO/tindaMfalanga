import { NextResponse } from "next/server";
import { requireAuth, hasRole } from "@/lib/auth";
import { syncToSupabase } from "@/lib/supabase-backup";

/**
 * POST /api/backup/sync
 * Déclenche la sauvegarde SQLite → Supabase.
 * Protégé par : Admin OU secret (x-backup-secret) pour cron externe.
 */
export async function POST(req: Request) {
  const secret = req.headers.get("x-backup-secret");
  const expected = process.env.BACKUP_SECRET;
  const hasValidSecret = expected && secret === expected;

  if (!hasValidSecret) {
    try {
      const session = await requireAuth();
      if (!hasRole(session, ["ADMIN"])) {
        return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }
  }

  const result = await syncToSupabase();
  if (result.ok) {
    return NextResponse.json({ ok: true, rows: result.rows });
  }
  return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
}
