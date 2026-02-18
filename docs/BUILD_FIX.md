# Erreur "Unexpected end of JSON input" au build

## Problème

`npm run build` échoue avec :
```
Unexpected end of JSON input
```
sur les routes API (colis, transferts) et les composants (caisse-section, colis-table).

## Cause

Bug dans Next.js 14.2.x : les loaders webpack reçoivent parfois des chaînes vides ou mal formées et `JSON.parse("")` déclenche cette erreur. La cause exacte n'est pas identifiée (chemins Windows, parallélisme du build, etc.).

## Solutions

### 1. Utiliser le mode développement

`npm run dev` fonctionne correctement. Pour le développement local, c'est suffisant.

### 2. Déploiement (Vercel, Railway, etc.)

Les plateformes cloud compilent sous Linux. Le build devrait y réussir. Tester le déploiement même si le build local échoue.

### 3. Build local (contournement)

Si un build local est nécessaire :
```powershell
# Arrêter le serveur dev (Ctrl+C)
Remove-Item -Recurse -Force node_modules, .next -ErrorAction SilentlyContinue
npm install
npm run build
```

### 4. Mise à jour de Next.js

Surveiller les mises à jour de Next.js ; ce type de bug est souvent corrigé dans les versions suivantes.
