/**
 * Migration SQLite → Supabase en 2 étapes
 *
 * Étape 1: npx tsx scripts/migrate-sqlite-to-supabase.ts export
 *   → Lit SQLite, écrit prisma/migration-data.json (pas de réseau)
 *
 * Étape 2: npx tsx scripts/migrate-sqlite-to-supabase.ts import
 *   → Lit le JSON, insère dans Supabase via Prisma
 *
 * Ou en une fois: npx tsx scripts/migrate-sqlite-to-supabase.ts
 */

import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { PrismaClient } from "@prisma/client";

const sqlitePath = path.join(__dirname, "../prisma/dev.db");
const jsonPath = path.join(__dirname, "../prisma/migration-data.json");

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
];

const BOOLEAN_COLUMNS = ["isActive", "isVerified", "isBlocked"];
const DATE_COLUMNS = [
  "createdAt", "updatedAt", "openedAt", "closedAt",
  "withdrawnAt", "arrivedAt", "sentAt"
];

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if ((value === 0 || value === 1) && BOOLEAN_COLUMNS.includes(key)) {
      result[key] = value === 1;
    } else if (
      (typeof value === "number" && DATE_COLUMNS.includes(key)) ||
      (typeof value === "number" && value > 1000000000000)
    ) {
      result[key] = new Date(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function exportToJson() {
  console.log("📤 Étape 1: Export SQLite → JSON");
  const sqlite = new Database(sqlitePath, { readonly: true });
  const data: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    const rows = sqlite.prepare(`SELECT * FROM "${table}"`).all() as Record<string, unknown>[];
    data[table] = rows.map(normalizeRow);
    console.log(`  ${table}: ${rows.length} enregistrement(s)`);
  }
  sqlite.close();
  fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), "utf-8");
  console.log(`\n✅ Export terminé → ${jsonPath}\n`);
}

async function importFromJson() {
  console.log("📥 Étape 2: Import JSON → Supabase");
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Fichier introuvable: ${jsonPath}. Exécutez d'abord: npx tsx scripts/migrate-sqlite-to-supabase.ts export`);
  }
  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as Record<string, Record<string, unknown>[]>;
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const [table, rows] of Object.entries(rawData)) {
    data[table] = rows.map((row) => {
      const normalized: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) {
        if ((value === 0 || value === 1) && BOOLEAN_COLUMNS.includes(key)) {
          normalized[key] = value === 1;
        } else if (
          (typeof value === "number" && DATE_COLUMNS.includes(key)) ||
          (typeof value === "number" && value > 1000000000000)
        ) {
          normalized[key] = new Date(value);
        } else {
          normalized[key] = value;
        }
      }
      return normalized;
    });
  }
  const prisma = new PrismaClient();

  const modelMap: Record<string, keyof PrismaClient> = {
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
    AuditLog: "auditLog",
  };

  try {
    for (const table of TABLES) {
      const rows = data[table] || [];
      const model = modelMap[table];
      if (!model || rows.length === 0) {
        console.log(`  ${table}: 0 enregistrement (ignoré)`);
        continue;
      }
      const prismaModel = prisma[model] as { upsert: (args: unknown) => Promise<unknown> };
      for (const row of rows) {
        await prismaModel.upsert({
          where: { id: row.id as string },
          create: row as Record<string, never>,
          update: row as Record<string, never>,
        });
      }
      console.log(`  ${table}: ${rows.length} enregistrement(s) migré(s)`);
    }
    console.log("\n✅ Import terminé avec succès !");
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const mode = process.argv[2] || "all";
  console.log("🚀 Migration SQLite → Supabase\n");

  if (mode === "export") {
    exportToJson();
    return;
  }
  if (mode === "import") {
    await importFromJson();
    return;
  }
  if (mode === "all") {
    exportToJson();
    await importFromJson();
    return;
  }
  console.log("Usage: npx tsx scripts/migrate-sqlite-to-supabase.ts [export|import|all]");
  console.log("  export - Exporte SQLite vers JSON (sans réseau)");
  console.log("  import - Importe JSON vers Supabase");
  console.log("  all    - Exporte puis importe (défaut)");
}

main().catch((err) => {
  console.error("\n❌ Erreur:", err);
  process.exit(1);
});
