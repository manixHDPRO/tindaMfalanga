# Gestion de la caisse - TindaMfanga

## Principes (bonnes pratiques)

Inspiré des procédures de gestion de caisse en commerce et agences de transfert d'argent :

### 1. Ouverture (début de journée/shift)
- Comptage manuel du **fonds de caisse** (float)
- Enregistrement : montant + date/heure
- **Une seule caisse ouverte par agence** (partagée entre tous les utilisateurs de l'agence)
- **Seuls l'Admin et le Superviseur** peuvent ouvrir/fermer une caisse

### 2. Pendant la journée
- **Entrées automatiques** : chaque transfert (totalPaid) et colis (fee) crédite la caisse
- **Sorties automatiques** : chaque retrait de transfert débite la caisse
- **Mouvements manuels** : ALIMENTATION (apport de fonds), RETRAIT (remise en banque/coffre)

### 3. Fermeture (fin de journée)
- **Comptage physique** des espèces en caisse
- **Solde théorique** = Ouverture + Entrées - Sorties
- **Rapprochement** : écart = Compté - Théorique
- Enregistrement de l'écart et motif si nécessaire
- Clôture définitive (Z de caisse)

### 4. Traçabilité
- Chaque mouvement lié à une opération quand pertinent (transfert, colis)
- Audit de toutes les opérations
