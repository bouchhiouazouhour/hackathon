# Hackathon Dauphine Tunis 2026 : l'app qui lit les papiers

Une personne qui ne sait pas lire photographie un document. L'app le lit, l'explique à voix haute (darija, arabe simple ou français) et propose des actions : rappel avant la date limite, appel d'un numéro, message à un proche. L'utilisateur confirme toujours.

## Dossiers

| Dossier | Rôle |
|---|---|
| `app/` | App Expo (SDK 58, Expo Router, TypeScript), testée dans Expo Go |
| `supabase/functions/agent/` | Edge Function principale : agent d'entrée (qualité de la photo, extraction, propositions d'actions) |
| `supabase/functions/analyse/` | Edge Function simple : photo vers analyse vérifiée (repli si l'agent échoue) |
| `supabase/functions/_shared/agent.ts` | Agent : boucle d'appel d'outils de Claude, 4 étapes au plus |
| `supabase/functions/_shared/pipeline.ts` | Pipeline : Claude vision, validation Zod, vérifications en code, garde-fou |
| `shared/types.ts` | Contrat de données commun (référence). Après modification : `npm run sync:types` |
| `shared/mock.json` | Réponse d'exemple : l'app l'utilise si aucun serveur n'est configuré |
| `scripts/` | Tests locaux du backend |

## Agent d'entrée

L'app mesure la netteté et la luminosité de la photo (sans IA), puis envoie la photo, ces mesures et l'historique local des rappels (émetteur et date limite seulement) à la fonction `agent`.
L'agent (Claude Haiku) choisit ses outils :

| Outil | Ce que fait le code |
|---|---|
| `check_image_quality` | Verdict selon des seuils fixes (`SEUILS` dans `agent.ts`) |
| `extract_document_data` | Analyse existante : Claude Sonnet, Zod, garde-fou anti-hallucination. Lancée dès le début si la photo semble bonne |
| `ask_retake` | Phrase de reprise écrite en code (floue, sombre, coupée, pas un document, page manquante) |
| `propose_reminders` | Vérifie que la date existe et est future, calcule J-3 / J-1 / jour J (pénalité ou enjeu fort) ou J-1, signale un rappel déjà programmé |
| `propose_call` | Vérifie que le numéro figure dans l'extraction |
| `propose_share` | Proposition seulement, jamais d'envoi automatique |

Rien n'est exécuté sans le ✓ de l'utilisateur. Si l'agent échoue, la fonction répond avec l'analyse simple et des actions calculées en code ; si la fonction `agent` ne répond pas, l'app appelle `analyse`.

## Historique local

Chaque analyse est enregistrée sur le téléphone (`app/src/lib/historique.ts`, 30 documents au plus, sans photo).
L'écran Historique (icône horloge sur l'accueil) relit un document sans rappeler Claude et montre ses rappels à venir, annulables.
Un document rephotographié est reconnu par son identifiant (type + montant à payer + date la plus tardive, `app/src/lib/document-id.ts`) : pas de doublon, et les rappels déjà programmés ne sont pas reproposés. « Tout effacer » vide aussi l'historique et annule les notifications.

## Lancer l'app

```powershell
cd app
npm install
copy .env.example .env   # puis remplir EXPO_PUBLIC_APP_SECRET
npx expo start
```

Sans `.env`, l'app démarre en **mode mock** (bandeau rouge).

## Tester le backend en local (sans Supabase)

```powershell
npm install
copy .env.example .env   # remplir ANTHROPIC_API_KEY et APP_SECRET
npm run test:verif                                   # vérifications en code, sans appel IA
npm run test:historique                              # identifiant document, sans appel IA
npm run test:analyse -- test-docs\facture-fictive.jpg darija
npm run test:qualite -- test-docs\qualite             # seuils de netteté sur des vignettes de 512 px
npm run test:agent -- test-docs\facture-fictive.jpg test-docs\qualite\a-nette.jpg darija
```

## Déployer les fonctions

```powershell
npx supabase login
npx supabase secrets set --env-file .env --project-ref bhbazvitchglvllpwxzp
npx supabase functions deploy analyse --project-ref bhbazvitchglvllpwxzp --use-api
npx supabase functions deploy agent --project-ref bhbazvitchglvllpwxzp --use-api
```

## Règles

- Aucune clé d'IA dans l'app. Les secrets restent dans `.env` (ignoré par git) et dans les secrets Supabase.
- Les documents ne sont pas stockés. Préférences, rappels et historique restent sur le téléphone.
- Rien n'est envoyé ou appelé automatiquement.
