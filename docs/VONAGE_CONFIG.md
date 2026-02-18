# Configuration Vonage pour TindaMfanga

Ce guide vous aide à configurer Vonage (anciennement Nexmo) pour l'envoi de SMS aux clients, en alternative à Twilio.

## 1. Créer un compte Vonage

1. Rendez-vous sur [vonage.com](https://www.vonage.com) ou [developer.vonage.com](https://developer.vonage.com)
2. Créez un compte
3. Complétez l'onboarding (indiquez si vous êtes développeur, etc.)

## 2. Récupérer les identifiants

### API Key et API Secret

1. Connectez-vous au [Vonage API Dashboard](https://dashboard.nexmo.com/)
2. Sur le tableau de bord, vous verrez :
   - **API Key** (clé publique)
   - **API Secret** (cliquez pour le révéler)

### Sender ID (expéditeur)

Vonage permet deux types d'expéditeur :

1. **Alphanumérique** (recommandé pour débuter) : ex. `TindaMfanga`, `AGENCIA`, etc.
   - Max 11 caractères
   - Disponible dans de nombreux pays dont la RDC
   - Gratuit, pas besoin d'acheter un numéro

2. **Numéro** : numéro Vonage dédié (payant)
   - Achetez un numéro dans **Numbers** → **Buy Numbers**
   - Obligatoire pour certains pays

## 3. Configurer le fichier .env

Ouvrez le fichier `.env` à la racine du projet et ajoutez :

```env
# Vonage (SMS) - dashboard.nexmo.com
# Utilisé si Twilio n'est pas configuré
VONAGE_API_KEY="votre_api_key"
VONAGE_API_SECRET="votre_api_secret"
VONAGE_FROM="TindaMfanga"
```

- **VONAGE_FROM** : optionnel. Sender ID affiché aux destinataires (par défaut : `TindaMfanga`). Numéro E.164 ou nom alphanumérique (11 caractères max).

Pour utiliser Vonage à la place de Twilio, commentez ou supprimez les variables Twilio :

```env
# TWILIO_ACCOUNT_SID="..."
# TWILIO_AUTH_TOKEN="..."
# TWILIO_PHONE_NUMBER="..."
```

## 4. Priorité des providers

L'application essaie les providers dans cet ordre pour les SMS :

1. **Twilio** (si `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` sont définis)
2. **Vonage** (si `VONAGE_API_KEY` et `VONAGE_API_SECRET` sont définis)
3. API générique (si `SMS_API_URL` est défini)
4. Mode simulé (log uniquement)

## 5. Redémarrer l'application

Après avoir modifié `.env`, redémarrez le serveur :

```bash
npm run dev
```

## 6. Tester

Créez un transfert ou un colis. Un SMS sera envoyé au numéro du client si la configuration Vonage est correcte et Twilio n'est pas configuré.

Vérifiez l'historique dans **Paramètres** → **Notifications**.

## Format des numéros

Les numéros sont automatiquement convertis au format E.164 :

- `0812345678` (RDC) → `+243812345678`
- `+243812345678` → inchangé

## Dépannage

- **Status 1** : Throttled – trop de requêtes, attendez un peu
- **Status 2** : Missing params – vérifiez les paramètres (to, from, text)
- **Status 3** : Invalid params – format invalide (ex. numéro, sender ID)
- **Status 4** : Invalid credentials – API Key ou API Secret incorrect
- **Status 5** : Internal error – erreur Vonage, réessayez plus tard
- **Status 6** : Invalid route – le numéro destinataire n'est pas atteignable
- **Status 7** : Barred – numéro bloqué ou non supporté
- **Status 15** : Invalid destination address – numéro invalide

Consultez la [documentation Vonage SMS API](https://developer.vonage.com/en/api/sms/overview) pour plus de détails.

## SMS internationaux (ex. Afrique du Sud)

Pour envoyer vers l'étranger (ex. Afrique du Sud +27) :

1. **Format du numéro** : saisir avec l'indicatif pays, ex. `+27821234567` ou `27821234567`.
2. **Erreur de statut** : consulter **Paramètres → Notifications** pour voir le message d'erreur Vonage exact.
3. **Sender ID** : certains pays (ex. Afrique du Sud) peuvent exiger un numéro Vonage dédié au lieu d'un nom alphanumérique. Dans ce cas, achetez un numéro Vonage et définissez `VONAGE_FROM="+27XXXXXXXXX"` ou le numéro approprié.
4. **Support Vonage** : en cas de blocage, contacter le [support Vonage](https://api.support.vonage.com/) pour les restrictions pays par pays.
