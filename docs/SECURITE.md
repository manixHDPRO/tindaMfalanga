# Sécurité - TindaMfanga

## ✅ Mesures en place

### Authentification
- **Mots de passe** : bcrypt avec 12 rounds (hash sécurisé)
- **Sessions** : JWT (HS256) stocké en cookie **httpOnly** (non accessible en JavaScript)
- **Cookie** : `secure: true` en production, `sameSite: lax` (protection CSRF partielle)
- **Expiration** : 7 jours

### Autorisation
- **requireAuth()** : toutes les API métier vérifient l'authentification
- **hasRole()** : contrôle des rôles (ADMIN, SUPERVISEUR, CAISSIER, etc.)
- **Comptes désactivés** : vérification `isActive` à chaque requête

### Données
- **Prisma** : requêtes paramétrées (protection SQL injection)
- **Zod** : validation des entrées sur les API critiques
- **Filtrage par agence** : les caissiers ne voient que les données de leur agence

### Audit
- Journalisation des actions sensibles (connexions, transferts, etc.)

---

## ✅ Recommandations appliquées

- **JWT_SECRET** : Remplacé par un secret aléatoire (32 octets)
- **BACKUP_SECRET** : Défini pour les appels cron
- **.env.example** : Template créé (sans valeurs sensibles)

---

## ⚠️ Pour la production

### HTTPS
Servez l'application uniquement en HTTPS (géré par votre hébergeur).

### Variables d'environnement
- Ne jamais committer `.env`
- Utiliser des secrets managés (Vercel, AWS Secrets, etc.)

### Cron backup
Pour déclencher la sync via cron externe :
```bash
curl -X POST https://votre-domaine.com/api/backup/sync -H "x-backup-secret: VOTRE_BACKUP_SECRET"
```

---

## 🔒 Corrections appliquées

- **API backup/sync** : protégée par authentification Admin OU `x-backup-secret`
- **.gitignore** : créé pour exclure `.env` et les fichiers sensibles
