-- Créer la table RolePermission dans Supabase (exécuter dans le SQL Editor)
-- Nécessaire pour la synchronisation backup SQLite → Supabase

CREATE TABLE IF NOT EXISTS "RolePermission" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "role" TEXT NOT NULL,
  "permissionCode" TEXT NOT NULL,
  CONSTRAINT "RolePermission_role_permissionCode_key" UNIQUE ("role", "permissionCode")
);

CREATE INDEX IF NOT EXISTS "RolePermission_role_idx" ON "RolePermission"("role");
