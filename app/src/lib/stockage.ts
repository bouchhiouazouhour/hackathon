// Tout reste sur le téléphone (AsyncStorage). Rien n'est stocké sur un serveur.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import type { Langue, Proche, Rappel } from "@shared/types";

const CLES = { prefs: "prefs-v1", rappels: "rappels-v1" };

// afficher_texte : option des réglages. Par défaut, le résumé n'est pas écrit à l'écran (écrans sans mots).
// mode_demo : le rappel sonne 10 secondes après le ✓ (présentation). Désactivé par défaut.
export type Prefs = { onboarding_fait: boolean; langue: Langue; proche: Proche | null; afficher_texte: boolean; mode_demo: boolean; conditions_version: number };
const PREFS_DEFAUT: Prefs = { onboarding_fait: false, langue: "darija", proche: null, afficher_texte: false, mode_demo: false, conditions_version: 0 };

async function lire<T>(cle: string, defaut: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(cle);
    return v ? { ...defaut, ...JSON.parse(v) } : defaut;
  } catch {
    return defaut;
  }
}

export const lirePrefs = () => lire(CLES.prefs, PREFS_DEFAUT);
export async function ecrirePrefs(p: Partial<Prefs>) {
  const actuel = await lirePrefs();
  const nouveau = { ...actuel, ...p };
  await AsyncStorage.setItem(CLES.prefs, JSON.stringify(nouveau));
  return nouveau;
}

export async function lireRappels(): Promise<Rappel[]> {
  try {
    const v = await AsyncStorage.getItem(CLES.rappels);
    return v ? JSON.parse(v) : [];
  } catch {
    return [];
  }
}
export async function ajouterRappels(r: Rappel[]) {
  const tous = [...(await lireRappels()), ...r];
  await AsyncStorage.setItem(CLES.rappels, JSON.stringify(tous));
}
export async function ecrireRappels(r: Rappel[]) {
  await AsyncStorage.setItem(CLES.rappels, JSON.stringify(r));
}

// Bouton "tout effacer" (vie privée) : préférences, rappels, historique, et notifications programmées.
export async function toutEffacer() {
  await AsyncStorage.multiRemove([CLES.prefs, CLES.rappels, "historique-v1"]);
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
