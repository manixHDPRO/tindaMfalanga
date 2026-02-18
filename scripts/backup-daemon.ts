/**
 * Démon de sauvegarde : sync SQLite → Supabase toutes les 5 minutes.
 * Lancer dans un terminal séparé : npm run backup:daemon
 */
import "dotenv/config";
import { syncToSupabase } from "../lib/supabase-backup";

const INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function run() {
  const r = await syncToSupabase();
  if (r.ok) console.log(`[${new Date().toISOString()}] Backup OK: ${r.rows} lignes`);
  else console.error(`[${new Date().toISOString()}] Backup échoué:`, r.error);
}

console.log("Démon de backup démarré (sync toutes les 5 min). Ctrl+C pour arrêter.");
run();
setInterval(run, INTERVAL_MS);
