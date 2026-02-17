# TindaMfanga

Plateforme professionnelle de gestion d'agence de **transferts d'argent** et **envois de colis** avec notifications **SMS** et **WhatsApp**.

## Fonctionnalités

- **Gestion des clients** (KYC, pièces d'identité)
- **Transferts d'argent** (création, retrait, suivi)
- **Colis** (enregistrement, suivi, statuts)
- **Caisse** (ouverture, mouvements, historique)
- **Notifications** automatisées SMS/WhatsApp
- **Tableaux de bord** et reporting
- **Authentification** et rôles (Admin, Superviseur, Caissier, Comptable, Auditeur)

## Démarrage rapide

```bash
# Installer les dépendances
npm install

# Configurer la base de données
cp .env.example .env
# Éditer .env si nécessaire

# Créer les tables et seed
npx prisma generate
npx prisma db push
npm run db:seed

# Lancer l'application
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

### Comptes de démo

| Email | Mot de passe | Rôle |
|-------|--------------|------|
| admin@tindamfanga.cd | password123 | Admin |
| caissier@tindamfanga.cd | password123 | Caissier |

## Configuration des notifications

Pour les envois réels SMS/WhatsApp, configurer dans `.env` :

- **SMS** : `SMS_API_URL`, `SMS_API_KEY` (selon votre fournisseur)
- **WhatsApp** : `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (API Business)

Sans configuration, les notifications sont simulées et enregistrées en base.

## Structure technique

- **Next.js 15** (App Router)
- **Prisma** + SQLite (dev) / PostgreSQL (prod)
- **Tailwind CSS** + Radix UI
- **JWT** pour l'authentification
