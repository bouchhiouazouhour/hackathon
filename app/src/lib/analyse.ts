// Photo -> redimensionnement 1568 px -> fonction Supabase "analyse" -> ReponseAnalyse.
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { Langue, ReponseAnalyse } from "@shared/types";
import mock from "@shared/mock.json";
import { APP_SECRET, MODE_MOCK, URL_ANALYSE } from "./config";

export type Photo = { uri: string; base64: string };

export async function prendrePhoto(source: "camera" | "galerie"): Promise<Photo | null> {
  if (source === "camera") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
  const res =
    source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets[0]) return null;

  // Même réglage que le prototype : 1568 px max sur le grand côté, JPEG 0,7.
  const a = res.assets[0];
  const max = 1568;
  const ctx = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > max) ctx.resize(a.width >= a.height ? { width: max } : { height: max });
  const img = await ctx.renderAsync();
  const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return { uri: saved.uri, base64: saved.base64 ?? "" };
}

export async function analyser(photo: Photo, langue: Langue): Promise<ReponseAnalyse> {
  if (MODE_MOCK) {
    await new Promise((r) => setTimeout(r, 1500));
    return mock as ReponseAnalyse;
  }
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), 45_000);
  try {
    const r = await fetch(URL_ANALYSE, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-app-secret": APP_SECRET },
      body: JSON.stringify({ imageBase64: photo.base64, langue }),
      signal: controle.signal,
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.erreur ?? `Erreur ${r.status}`);
    return data as ReponseAnalyse;
  } finally {
    clearTimeout(minuteur);
  }
}

// Le dernier résultat, partagé entre l'écran d'accueil et l'écran résultat (pas stocké : vie privée).
export const memoire: { dernier: ReponseAnalyse | null } = { dernier: null };
