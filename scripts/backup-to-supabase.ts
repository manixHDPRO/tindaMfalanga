/**
 * Script manuel de sauvegarde SQLite → Supabase
 * Usage: npm run backup:sync
 */
import "dotenv/config";
import { syncToSupabase } from "../lib/supabase-backup";

syncToSupabase()
  .then((r) => {
    if (r.ok) console.log(`✅ Backup OK: ${r.rows} lignes syncées`);
    else console.error("❌ Backup échoué:", r.error);
    process.exit(r.ok ? 0 : 1);
  })
  .catch((e) => {
    console.error("❌ Erreur:", e);
    process.exit(1);
  });
