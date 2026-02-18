# Sauvegarde automatique vers Supabase

L'application utilise **SQLite** comme base principale (rapide, locale) et **Supabase** comme backup cloud.

## Fonctionnement

1. **Base principale** : Toutes les lectures/écritures passent par SQLite (`prisma/dev.db`)
2. **Sauvegarde** : À déclencher manuellement ou via le démon (voir ci-dessous)

## Configuration

Dans `.env` :

```env
# SQLite - base principale
DATABASE_URL="file:./dev.db"

# Supabase - backup
SUPABASE_BACKUP_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"
```

## Déclencher le backup

**Une fois :**
```bash
npm run backup:sync
```

**En continu (démon, dans un 2ᵉ terminal) :**
```bash
npm run backup:daemon
```
Sync toutes les 5 minutes tant que le processus tourne.

**Via l'API** (pour un cron externe, ex. Planificateur Windows) :

```bash
curl -X POST http://localhost:3000/api/backup/sync \
  -H "x-backup-secret: VOTRE_SECRET"
```

Ajoutez `BACKUP_SECRET=votre-secret` dans `.env` pour activer la protection.

## Prérequis Supabase

La base Supabase doit avoir le même schéma que SQLite. Si vous avez déjà migré vers Supabase, les tables existent.

**Table RolePermission (ajoutée récemment)** : si la table n'existe pas encore, ouvrez `scripts/supabase-create-role-permission.sql` et exécutez son contenu dans le SQL Editor Supabase (Dashboard → SQL Editor).

**Pour une migration initiale complète**, utilisez le script existant en configurant temporairement `DATABASE_URL` vers Supabase avant l'import.

**Pour la sauvegarde courante**, `npm run backup:sync` suffit — le sync envoie les données vers Supabase (les tables doivent déjà exister).
