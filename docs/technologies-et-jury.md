# ainIA : technologies réellement dans le code, et questions probables du jury

Vérifié dans le code de la branche `main` le 13/12/2026. « Testé » veut dire lancé par nous au moins une fois, pas validé sur de vrais utilisateurs.

## 1. Vue d'ensemble

| Brique | Technologie | Où |
|---|---|---|
| App mobile | Expo SDK 58, React Native, Expo Router, TypeScript | `app/` |
| Serveur | Supabase Edge Functions (Deno), sans base de données | `supabase/functions/agent`, `supabase/functions/analyse` |
| Lecture de l'image | Claude Sonnet 5.5 (modèle de vision d'Anthropic), sortie JSON imposée par un schéma | `supabase/functions/_shared/pipeline.ts` |
| Agent | Claude Haiku 5.5 avec des outils, 4 étapes maximum | `supabase/functions/_shared/agent.ts` |
| Voix | `expo-speech` = la synthèse vocale installée sur le téléphone (Google sur Android, Apple sur iPhone) | `app/src/lib/voix.ts` |
| Netteté de la photo | Calcul dans l'app (variance du laplacien, luminosité) sur une vignette de 512 px, `jpeg-js` | `app/src/lib/qualite.ts` |
| Rappels | Notifications locales programmées (`expo-notifications`), sans serveur | `app/src/lib/rappels.ts` |
| Stockage | `AsyncStorage` sur le téléphone : préférences, rappels, 30 derniers documents (sans photo) | `app/src/lib/stockage.ts`, `historique.ts` |

## 2. Lecture de l'image (pas d'OCR séparé)

- Pas de Tesseract ni de Google Vision. La photo (JPEG compressé) est envoyée à la fonction Supabase, qui l'envoie à Claude Sonnet 5.5.
- Claude lit et comprend en une étape : type de document, émetteur, montants, dates, numéros, pièges, et un résumé de 3 phrases dans la langue choisie.
- La réponse est forcée dans un schéma JSON, puis **revérifiée par du code** (`verifier`) :
  - dates invalides retirées ;
  - numéros non tunisiens retirés ;
  - montants invalides retirés ;
  - **garde-fou anti-invention** : tout chiffre du résumé qui n'apparaît pas dans les données extraites fait remplacer le résumé par un résumé de secours écrit par le code.
- Repli automatique d'Anthropic (`fallbacks: "default"`) si le modèle refuse.

## 3. Ce que fait l'agent

L'agent (Claude Haiku 5.5) reçoit la mesure de netteté et la liste des rappels déjà programmés, puis choisit ses outils :

| Outil | Rôle |
|---|---|
| `check_image_quality` | Lit le verdict de netteté et de luminosité |
| `extract_document_data` | Lance la lecture par Claude Sonnet (démarrée en avance si la photo est bonne, pour gagner du temps) |
| `ask_retake` | Demande de reprendre la photo (floue, sombre, coupée, pas un document) avec une phrase écrite par le code |
| `propose_reminders` | Propose des rappels J-3, J-1, jour J si l'enjeu est fort, sinon J-1 ; signale un rappel déjà programmé |
| `propose_call` | Propose d'appeler un numéro, seulement s'il figure dans le document |
| `propose_share` | Propose de partager avec un proche |

- **Rien n'est exécuté sans le ✓ de l'utilisateur.** L'agent propose, l'app exécute après validation.
- Jamais d'envoi automatique à un proche : l'app prépare le message, l'utilisateur l'envoie.
- Si l'agent échoue : analyse simple et actions calculées par le code. Si la fonction `agent` ne répond pas : l'app appelle `analyse`.

## 4. Voix

- **Moteur :** `expo-speech`, c'est-à-dire la voix du téléphone, pas Azure ni ElevenLabs.
- **Pas de voix tunisienne native.** Le darija, écrit en lettres arabes, est lu par une voix arabe. Cela explique l'accent « standard » et le côté robotique.
- **Correctif du 13/12 :** l'app choisit maintenant la meilleure voix installée. Elle prend ar-TN si le téléphone en a une. Sinon elle prend une voix arabe de qualité « Enhanced » quand elle existe.
- **Mots en arabe standard :** ils venaient du texte écrit par Claude, pas de la voix. Le prompt contient maintenant :
  - un glossaire tunisien (الضو، تخلّص، لازمك، خطية…) ;
  - la liste des mots d'arabe standard interdits ;
  - des modèles de phrases.
  - Test sur la facture fictive : « هاذي فاتورة الضو متاع الستاغ. لازمك تخلّص 85.400 دينار قبل 15/01/2027. »
- **Vision (non fait) :** une voix neuronale ar-TN (Azure, voix Reem et Hedi) donnerait une vraie prononciation tunisienne. Elle demande une clé et un appel serveur. Limites du palier gratuit non vérifiées.

## 5. Données et vie privée

| Donnée | Où elle va | Durée |
|---|---|---|
| Photo de la facture | App → fonction Supabase → API Anthropic | Pas gardée par nos fonctions. Rétention chez Anthropic : selon sa politique, non vérifiée par nous |
| Résultat (JSON) | Téléphone uniquement | 30 derniers documents, effaçables |
| Rappels, préférences, proche | Téléphone uniquement | Jusqu'à « Tout effacer » |
| Journaux serveur | Supabase | Uniquement durée, type de document et actions, pas le contenu |

- Le stockage du téléphone **n'est pas chiffré par l'app** (seulement par le téléphone quand il est verrouillé). Le texte de confidentialité ne le promet plus.
- La clé Anthropic n'est jamais dans l'app. L'app envoie seulement un secret partagé (`x-app-secret`). Ce secret est extractible de l'app, donc ce n'est pas une vraie authentification.

## 6. Ce qui est testé, non testé, vision

**Testé**
- La lecture de la facture fictive en darija, en français et en arabe.
- L'agent sur une photo nette, floue et limite : 1 à 8 secondes selon le cas.
- Les vérifications par code et l'identifiant de l'historique.
- L'app compile et s'exporte pour Android.
- Amine a utilisé l'app avec l'agent et l'historique sur téléphone.

**Non testé**
- De vraies factures abîmées ou froissées.
- Des notifications avec l'app fermée.
- Le nouvel écran de confidentialité et le bouton poubelle sur téléphone.
- La nouvelle sélection de voix.
- Des utilisateurs analphabètes réels.

**Vision**
- Une voix neuronale tunisienne.
- La reconnaissance vocale (« قول إيه »).
- Les ordonnances et les courriers administratifs au-delà des factures.
- Un partenariat avec la STEG ou la SONEDE et un modèle B2B.

## 7. Questions probables du jury

**« Vous utilisez un OCR ? »**
Non, un modèle multimodal (Claude Sonnet 5.5) qui lit et comprend en une étape, puis du code qui revérifie chaque chiffre.

**« Et si l'IA invente un montant ? »**
Tout chiffre du résumé absent des données extraites fait remplacer le résumé par un texte généré par le code. Les dates et numéros invalides sont retirés. Le risque reste une mauvaise lecture d'un chiffre bien présent : c'est une aide à la compréhension, pas une garantie.

**« En quoi c'est agentique ? »**
L'agent décide des étapes : refaire la photo, lire, proposer un rappel adapté à l'enjeu, appeler ou partager. Il évite les doublons de rappel. L'utilisateur valide toujours. 4 étapes maximum.

**« La voix est-elle vraiment tunisienne ? »**
Le texte est en darija. La voix est une voix arabe du téléphone, pas tunisienne. Une voix neuronale ar-TN est la prochaine étape.

**« Où vont les données ? »**
La photo passe par notre fonction, qui ne la garde pas, puis chez Anthropic pour la lecture. Le résultat reste sur le téléphone : 30 documents au plus, effaçables.

**« Combien ça coûte par facture ? »**
Non mesuré précisément. Ordre de grandeur : quelques centimes, car le coût vient surtout de l'appel à Sonnet. À mesurer avant tout chiffre public.

**« Ça marche hors connexion ? »**
Non pour la lecture, qui a besoin du réseau. Oui pour relire l'historique et pour les rappels.

**« Pourquoi pas une app vocale complète ? »**
La reconnaissance vocale du darija n'est pas fiable aujourd'hui. On a choisi gros boutons, pictogrammes et voix en sortie.

**« Qui est responsable si l'app se trompe ? »**
L'app aide à comprendre et ne décide rien. Les actions sont proposées, puis validées par l'utilisateur. Le document original reste la référence.
