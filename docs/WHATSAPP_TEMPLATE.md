# Créer le template WhatsApp pour TindaMfanga

## Pourquoi un template ?

WhatsApp exige des **modèles de message pré-approuvés** pour envoyer des messages aux clients qui n'ont pas écrit dans les dernières 24 heures. Sans template, l’API rejette les messages.

---

## Étapes dans Meta

1. Ouvrez votre app **TindaMfalanga** sur [developers.facebook.com](https://developers.facebook.com).
2. Menu **Connecter à WhatsApp** → **Modèles de message** (ou **Configuration** → **Ressources**).
3. Cliquez sur **Créer un modèle** / **Créer un modèle de message**.

### Paramètres du template

| Champ | Valeur |
|-------|--------|
| **Nom du modèle** | `notification_tindamfanga01` |
| **Catégorie** | Utilitaire (Utility) |
| **Langue** | Français (fr) — utiliser `fr` dans WHATSAPP_TEMPLATE_LANG |
| **Corps du message** | `Notification : {{1}} — TindaMfanga` |

> Meta impose du texte avant ET après la variable.

4. Soumettez pour approbation.
5. L’approbation prend en général **quelques minutes à 24 heures**.

---

## Après approbation

1. Mettez à jour `.env` si besoin :
   ```
   WHATSAPP_TEMPLATE_NAME="notification_tindamfanga01"
   ```

2. Redémarrez l’application et créez un transfert pour tester.

---

## Voir les erreurs WhatsApp

En cas d’échec, allez dans **Paramètres** → **Notifications** dans l’app, puis consultez **Historique des notifications** pour voir le message d’erreur renvoyé par WhatsApp.
