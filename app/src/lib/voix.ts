// Synthèse vocale avec expo-speech (marche dans Expo Go).
// Pas de voix darija native : le texte darija (lettres arabes) est lu par une voix arabe.
import { useEffect, useState } from "react";
import * as Speech from "expo-speech";
import { setAudioModeAsync } from "expo-audio";
import type { Langue } from "@shared/types";

const CODE_VOIX: Record<Langue, string> = { darija: "ar", ar: "ar", fr: "fr-FR" };

// Meilleure voix installée sur le téléphone : ar-TN si elle existe, sinon une voix arabe « Enhanced » (neuronale),
// sinon la voix arabe par défaut. Pas de voix tunisienne dans la plupart des téléphones : c'est une voix arabe.
const PREFERENCES: Record<Langue, string[]> = { darija: ["ar-TN", "ar-MA", "ar-DZ", "ar"], ar: ["ar-SA", "ar-EG", "ar"], fr: ["fr-FR", "fr"] };
const voix: Partial<Record<Langue, string | null>> = {};
async function choisirVoix(langue: Langue): Promise<string | undefined> {
  if (langue in voix) return voix[langue] ?? undefined;
  try {
    const dispo = await Speech.getAvailableVoicesAsync();
    for (const code of PREFERENCES[langue]) {
      const candidates = dispo.filter((v) => v.language.replace("_", "-").toLowerCase().startsWith(code.toLowerCase()));
      const meilleure = candidates.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ?? candidates[0];
      if (meilleure) return (voix[langue] = meilleure.identifier);
    }
  } catch {}
  voix[langue] = null;
  return undefined;
}

let pret = false;
async function preparerAudio() {
  if (pret) return;
  // iOS : sans ça, la voix est muette quand le téléphone est en mode silencieux.
  // allowsRecording à false, sinon iOS envoie le son dans l'écouteur au lieu du haut-parleur.
  try {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
  } catch {}
  pret = true;
}

// Petit état partagé "l'app est en train de parler", pour le bouton pause/lecture.
let parlant = false;
const abonnes = new Set<(v: boolean) => void>();
function changer(v: boolean) {
  parlant = v;
  abonnes.forEach((f) => f(v));
}
export function useParlant() {
  const [v, setV] = useState(parlant);
  useEffect(() => {
    abonnes.add(setV);
    return () => void abonnes.delete(setV);
  }, []);
  return v;
}

export async function parler(texte: string, langue: Langue, auFini?: () => void) {
  await preparerAudio();
  const voixChoisie = await choisirVoix(langue);
  Speech.stop();
  changer(true);
  Speech.speak(texte, {
    language: CODE_VOIX[langue],
    voice: voixChoisie,
    rate: 0.9,
    onDone: () => {
      changer(false);
      auFini?.();
    },
    onStopped: () => changer(false),
    onError: () => changer(false),
  });
}

export function taire() {
  Speech.stop();
  changer(false);
}
