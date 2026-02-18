# Configuration Twilio pour TindaMfanga

Ce guide vous aide à configurer Twilio pour l'envoi de SMS aux clients.

## 1. Créer un compte Twilio

1. Rendez-vous sur [twilio.com](https://www.twilio.com)
2. Créez un compte (essai gratuit disponible)
3. Vérifiez votre numéro de téléphone et email

## 2. Récupérer les identifiants

### Account SID et Auth Token

1. Connectez-vous à la [Console Twilio](https://console.twilio.com)
2. Sur le tableau de bord, vous verrez :
   - **Account SID** (commence par `AC`)
   - **Auth Token** (cliquez sur "Show" pour le révéler)

### Numéro Twilio

1. Allez dans **Phone Numbers** → **Manage** → **Buy a number**
2. Sélectionnez un pays (ex. RDC +243, USA +1, France +33)
3. Cochez **SMS** dans les capacités
4. Achetez le numéro (crédits d'essai suffisent pour tester)
5. Notez le numéro au format E.164 (ex. `+243XXXXXXXXX`)

## 3. Configurer le fichier .env

Ouvrez le fichier `.env` à la racine du projet et ajoutez :

```env
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="votre_auth_token"
TWILIO_PHONE_NUMBER="+243XXXXXXXXX"
```

Remplacez par vos vraies valeurs. Ne partagez jamais votre Auth Token.

## 4. Redémarrer l'application

Après avoir modifié `.env`, redémarrez le serveur :

```bash
npm run dev
```

## 5. Tester

Créez un transfert ou un colis. Un SMS sera envoyé au numéro du client (expéditeur ou destinataire) si la configuration est correcte.

Vérifiez l'historique dans **Paramètres** → **Notifications**.

## Format des numéros

Les numéros sont automatiquement convertis au format E.164 :
- `0812345678` (RDC) → `+243812345678`
- `+243812345678` → inchangé

## Dépannage

- **Erreur 20003** : Auth Token invalide
- **Erreur 21211** : Numéro "From" invalide (vérifiez TWILIO_PHONE_NUMBER)
- **Erreur 21614** : Le numéro "To" n'est pas valide pour le pays de votre numéro Twilio
- **Erreur 21608** : Le numéro "To" n'a pas le SMS activé

Consultez les [codes d'erreur Twilio](https://www.twilio.com/docs/api/errors) pour plus de détails.
