/**
 * Sauvegarde automatique SQLite → Supabase
 * Sync les données de la base locale vers le cloud.
 */

import { Pool } from "pg";
import { prisma } from "@/lib/prisma";

const TABLES = [
  "Agency",
  "User",
  "Client",
  "PreferenceNotification",
  "ExchangeRate",
  "CashBox",
  "Transfert",
  "Colis",
  "CashMovement",
  "Tariff",
  "Notification",
  "AppSetting",
  "RolePermission",
  "AuditLog",
] as const;


type TableName = (typeof TABLES)[number];

const MODEL_MAP: Record<TableName, keyof typeof prisma> = {
  Agency: "agency",
  User: "user",
  Client: "client",
  PreferenceNotification: "preferenceNotification",
  ExchangeRate: "exchangeRate",
  CashBox: "cashBox",
  Transfert: "transfert",
  Colis: "colis",
  CashMovement: "cashMovement",
  Tariff: "tariff",
  Notification: "notification",
  AppSetting: "appSetting",
  RolePermission: "rolePermission",
  AuditLog: "auditLog",
};

function formatVal(val: unknown): string | number | boolean | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string") return val;
  return String(val);
}

export async function syncToSupabase(): Promise<{ ok: boolean; tables: number; rows: number; error?: string }> {
  const url = process.env.SUPABASE_BACKUP_URL;
  if (!url) {
    return { ok: false, tables: 0, rows: 0, error: "SUPABASE_BACKUP_URL non configuré" };
  }

  const pool = new Pool({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
  });

  let totalRows = 0;
  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    // 1. Vider les tables Supabase (CASCADE gère les clés étrangères)
    const tablesList = TABLES.map((t) => `"${t}"`).join(", ");
    await client.query(`TRUNCATE TABLE ${tablesList} CASCADE`);
    // 2. Insérer toutes les données actuelles de SQLite
    for (const table of TABLES) {
      const model = MODEL_MAP[table];
      const prismaModel = prisma[model] as { findMany: () => Promise<Record<string, unknown>[]> };
      const rows = await prismaModel.findMany();

      if (rows.length === 0) continue;

      const colsWithId = Object.keys(rows[0]) as string[];
      const placeholders = colsWithId.map((_, i) => `$${i + 1}`).join(", ");
      const updateSet = colsWithId
        .filter((c) => c !== "id")
        .map((c, i) => `"${c}" = EXCLUDED."${c}"`)
        .join(", ");
      const sql = `INSERT INTO "${table}" (${colsWithId.map((c) => `"${c}"`).join(", ")}) VALUES (${placeholders}) ON CONFLICT (id) DO UPDATE SET ${updateSet}`;

      for (const row of rows) {
        const vals = colsWithId.map((c) => {
          const v = row[c];
          if (v instanceof Date) return v.toISOString();
          return formatVal(v);
        });
        await client.query(sql, vals);
        totalRows++;
      }
    }

    await client.query("COMMIT");

    await prisma.appSetting.upsert({
      where: { key: "lastBackupAt" },
      create: { key: "lastBackupAt", value: new Date().toISOString() },
      update: { value: new Date().toISOString() },
    });

    return { ok: true, tables: TABLES.length, rows: totalRows };
  } catch (e) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        /* ignore */
      }
    }
    const err = e instanceof Error ? e.message : String(e);
    console.error("[supabase-backup]", err);
    return { ok: false, tables: 0, rows: totalRows, error: err };
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

let lastTriggerAt = 0;
const THROTTLE_MS = 5000; // Éviter les sync trop rapprochés

/** Déclenche une sync en arrière-plan (non bloquant). Appelé après chaque création/modification. */
export function triggerBackupSync(): void {
  if (!process.env.SUPABASE_BACKUP_URL) return;
  const now = Date.now();
  if (now - lastTriggerAt < THROTTLE_MS) return;
  lastTriggerAt = now;
  syncToSupabase().catch((e) => console.error("[supabase-backup] trigger:", e));
}
