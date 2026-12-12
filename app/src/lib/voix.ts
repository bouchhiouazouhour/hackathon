// Synthèse vocale avec expo-speech (marche dans Expo Go).
// Pas de voix darija native : le texte darija (lettres arabes) est lu par une voix arabe.
import * as Speech from "expo-speech";
import { setAudioModeAsync } from "expo-audio";
import type { Langue } from "@shared/types";

const CODE_VOIX: Record<Langue, string> = { darija: "ar", ar: "ar", fr: "fr-FR" };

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

export async function parler(texte: string, langue: Langue, auFini?: () => void) {
  await preparerAudio();
  Speech.stop();
  Speech.speak(texte, { language: CODE_VOIX[langue], rate: 0.9, onDone: auFini });
}

export function taire() {
  Speech.stop();
}
