// Historique local des documents analysés (AsyncStorage). Pas de photo, pas de serveur.
// Sert à relire un document sans rappeler Claude, et à reconnaître un document déjà photographié.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Analyse, Langue, ReponseAnalyse } from "@shared/types";
import { idDocument } from "./document-id";
import { annulerRappel, rappelsActifs } from "./rappels";

export const CLE_HISTORIQUE = "historique-v1";
const MAX = 30;

export type DocHistorique = {
  id: string; // identifiant document (document-id.ts) ou identifiant unique si non calculable
  analyse_le: string; // ISO, dernière analyse
  langue: Langue;
  analyse: Analyse; // JSON déjà validé et vérifié par le serveur
};

export async function lireHistorique(): Promise<DocHistorique[]> {
  try {
    const v = await AsyncStorage.getItem(CLE_HISTORIQUE);
    const l: DocHistorique[] = v ? JSON.parse(v) : [];
    return l.sort((x, y) => y.analyse_le.localeCompare(x.analyse_le));
  } catch {
    return [];
  }
}

// Supprime un document de l'historique et annule ses rappels à venir.
export async function supprimerDocument(id: string): Promise<void> {
  const liste = await lireHistorique();
  await AsyncStorage.setItem(CLE_HISTORIQUE, JSON.stringify(liste.filter((d) => d.id !== id)));
  for (const r of await rappelsActifs(id)) await annulerRappel(r.id);
}

// Ajoute ou met à jour. deja = true si le même document était déjà dans l'historique.
export async function enregistrerDocument(r: ReponseAnalyse, langue: Langue): Promise<{ doc: DocHistorique; deja: boolean }> {
  const liste = await lireHistorique();
  const id = idDocument(r.analyse) ?? `unique-${Date.now()}`;
  const deja = liste.some((d) => d.id === id);
  const doc: DocHistorique = { id, analyse_le: new Date().toISOString(), langue, analyse: r.analyse };
  const nouvelle = [doc, ...liste.filter((d) => d.id !== id)].slice(0, MAX); // les plus anciens sortent
  await AsyncStorage.setItem(CLE_HISTORIQUE, JSON.stringify(nouvelle));
  return { doc, deja };
}
