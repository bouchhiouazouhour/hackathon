// Adresse de la fonction Supabase "analyse" et secret simple partagé (en-tête x-app-secret).
// Valeurs dans app/.env (voir app/.env.example). Sans URL, l'app utilise le mock (shared/mock.json).
// Attention : une variable EXPO_PUBLIC_ est visible dans l'app. Le secret limite les abus, ce n'est pas une vraie sécurité.
export const URL_ANALYSE = process.env.EXPO_PUBLIC_URL_ANALYSE ?? "";
// Agent d'entrée : même projet, fonction "agent". Déduit de l'URL d'analyse si non précisé.
export const URL_AGENT = process.env.EXPO_PUBLIC_URL_AGENT ?? URL_ANALYSE.replace(/\/analyse$/, "/agent");
export const APP_SECRET = process.env.EXPO_PUBLIC_APP_SECRET ?? "";
export const MODE_MOCK = !URL_ANALYSE;
