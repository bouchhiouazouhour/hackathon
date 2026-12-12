// Rappels = notifications locales programmées sur le téléphone (marche dans Expo Go, sans serveur).
// Limite connue : si l'app est désinstallée ou le téléphone réinitialisé, les rappels sont perdus.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Analyse, Langue, Rappel } from "@shared/types";
import { ajouterRappels, ecrireRappels, lireRappels } from "./stockage";

const CANAL = "rappels";
export const DELAI_DEMO_MS = 10_000; // mode démo : le rappel sonne 10 s après le ✓

export async function preparerNotifications(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: "Rappels",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

// La date limite la plus utile : la première date future du document.
export function dateLimite(a: Analyse): { date: string; quoi: string } | null {
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const futures = a.dates.filter((d) => d.date && d.date >= aujourdHui).sort((x, y) => x.date.localeCompare(y.date));
  return futures[0] ?? null;
}

// Calendrier choisi selon l'enjeu : J-3, J-1 et le jour J si importance haute ou piège ; sinon J-1 seulement.
// Heure : 9 h du matin (heure du téléphone, supposé à l'heure de Tunis).
export function datesProposees(a: Analyse, limite: string, demo = false): Date[] {
  if (demo) return [new Date(Date.now() + DELAI_DEMO_MS)];
  const [y, m, d] = limite.split("-").map(Number);
  const jour = (decalage: number) => new Date(y, m - 1, d - decalage, 9, 0, 0);
  const ecarts = a.importance === "haute" || a.pieges.length > 0 ? [3, 1, 0] : [1];
  return ecarts.map(jour).filter((dt) => dt.getTime() > Date.now());
}

// Jours choisis par l'agent (AAAA-MM-JJ) -> rappels à 9 h, seulement dans le futur.
export function datesDepuisJours(jours: string[], demo = false): Date[] {
  if (demo) return [new Date(Date.now() + DELAI_DEMO_MS)];
  return jours
    .map((j) => {
      const [y, m, d] = j.split("-").map(Number);
      return new Date(y, m - 1, d, 9, 0, 0);
    })
    .filter((dt) => dt.getTime() > Date.now());
}

const TEXTE: Record<Langue, (quoi: string, limite: string) => string> = {
  darija: (quoi, limite) => `تفكير: ${quoi}. آخر أجل ${limite}.`,
  ar: (quoi, limite) => `تذكير: ${quoi}. آخر أجل ${limite}.`,
  fr: (quoi, limite) => `Rappel : ${quoi}. Date limite le ${limite}.`,
};

export async function programmerRappels(a: Analyse, dates: Date[], langue: Langue, limiteIso?: string, documentId?: string): Promise<Rappel[]> {
  const limite = (limiteIso && a.dates.find((d) => d.date === limiteIso)) || dateLimite(a);
  if (!limite) return [];
  const [y, m, d] = limite.date.split("-");
  const limiteLue = `${d}/${m}/${y}`;
  const quoi = [a.emetteur, limite.quoi].filter(Boolean).join(", ");
  const message = TEXTE[langue](quoi, limiteLue);
  const crees: Rappel[] = [];
  for (const dt of dates) {
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: "⏰ " + (a.emetteur || "Rappel"), body: message, data: { message, langue } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dt, channelId: CANAL },
    });
    crees.push({ id, titre: a.emetteur || "Rappel", message, date_rappel: dt.toISOString(), date_limite: limite.date, statut: "prevu", emetteur: a.emetteur, document_id: documentId });
  }
  await ajouterRappels(crees);
  return crees;
}

// Rappels encore à venir (statut prévu, date future), éventuellement pour un document donné.
export async function rappelsActifs(documentId?: string): Promise<Rappel[]> {
  const maintenant = new Date().toISOString();
  return (await lireRappels()).filter(
    (r) => r.statut === "prevu" && r.date_rappel > maintenant && (!documentId || r.document_id === documentId),
  );
}

// Annule la notification programmée et garde la trace (statut "annule").
export async function annulerRappel(id: string) {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  const tous = await lireRappels();
  await ecrireRappels(tous.map((r) => (r.id === id ? { ...r, statut: "annule" as const } : r)));
}
