# Test Claude vision sur des factures tunisiennes

But : photographier une facture (STEG, SONEDE, ordonnance...) avec ton téléphone, l'envoyer à Claude, voir le JSON et écouter le résumé.

## Comment ça marche

```
Téléphone (Expo Go)  --photo-->  Serveur sur ton PC (server/index.mjs)  --clé API-->  Claude
```

La clé reste sur ton PC. Dans le vrai MVP, le serveur sera remplacé par une Supabase Edge Function (même code, même JSON).

## 1. Mettre la clé API (une seule fois)

Ouvre ce fichier :

`C:\Users\amine\OneDrive\Desktop\Dauphine\Hackathon\test-claude\.env`

et colle ta clé juste après le `=` :

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
```

Pas d'espace, pas de guillemets. Le fichier est ignoré par git.

## 2. Démarrer (à chaque fois)

Dans PowerShell :

```powershell
cd "C:\Users\amine\OneDrive\Desktop\Dauphine\Hackathon\test-claude"
```

```powershell
npm run dev
```

Ça lance deux choses : `[serveur]` (Claude) et `[expo]` (l'app). Un QR code s'affiche.
Pour arrêter : `Ctrl + C`.

Si Windows affiche une fenêtre "Pare-feu" pour Node.js, coche **Réseaux privés** et clique **Autoriser**.

## 3. Ouvrir l'app sur le téléphone

- Le téléphone et le PC doivent être sur **le même Wi-Fi**.
- **Android** : ouvre Expo Go, appuie sur "Scan QR code", scanne le QR du terminal.
- **iPhone** : ouvre l'appareil photo normal, vise le QR code, touche la bannière "Ouvrir dans Expo Go".

Dans l'app : Photo (ou Galerie), choisis la langue, puis "Analyser avec Claude".

## Problèmes courants

| Problème | Solution |
|---|---|
| Le QR code ne charge pas / "Could not connect" | Wi-Fi différent, Wi-Fi public ou d'université (isolation des appareils). Utilise `npm run dev:tunnel`, ou le partage de connexion du téléphone pour le PC. |
| L'app s'ouvre mais "Network request failed" à l'analyse | Le téléphone n'atteint pas le port 3001 du PC. Autorise Node.js dans le pare-feu Windows (réseau privé), et mets ton Wi-Fi en "Réseau privé" dans Paramètres Windows. |
| En mode tunnel, l'analyse échoue | Le tunnel ne couvre que l'app, pas le serveur. Il faut alors le même Wi-Fi ou le partage de connexion, et `EXPO_PUBLIC_API_URL=http://IP_DU_PC:3001` dans `.env` (l'IP s'affiche au démarrage du serveur). |
| "Project is incompatible with this version of Expo Go" | Le projet est en SDK 58. Mets à jour Expo Go dans le Play Store / App Store. Sur Android, Expo CLI peut aussi installer la bonne version. |
| "Clé API vide" | Remplis `.env` (étape 1) puis relance `npm run dev`. |
| `401 invalid x-api-key` | Clé mal copiée. Recopie-la depuis console.anthropic.com. |
| Pas de voix en arabe | Le téléphone n'a pas de voix arabe installée. Android : Paramètres > Synthèse vocale > installer l'arabe. |

## Changer de modèle

Dans `.env` : `CLAUDE_MODEL=claude-sonnet-5-5` (environ 2 fois moins cher que `claude-opus-5-5`). Relance `npm run dev`.

## Fichiers

- `App.tsx` : l'écran (photo, réduction 1568 px JPEG 0,7, envoi, JSON, voix).
- `server/index.mjs` : appel à Claude, prompt et schéma JSON.
- `.env` : ta clé.
