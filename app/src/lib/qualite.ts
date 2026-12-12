// Contrôle de qualité de la photo, sans IA, sur le téléphone.
// Netteté = variance du laplacien sur une vignette en niveaux de gris (une photo floue a peu de contours nets).
// Luminosité = moyenne des gris. Les seuils sont appliqués côté serveur (supabase/functions/_shared/agent.ts).
import { decode } from "jpeg-js";
import type { Qualite } from "@shared/types";

export function mesurerQualiteJpeg(octets: Uint8Array): Qualite {
  const img = decode(octets, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 64 });
  const { width: w, height: h, data } = img;
  const gris = new Float32Array(w * h);
  let somme = 0;
  for (let i = 0, p = 0; i < gris.length; i++, p += 4) {
    const g = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    gris[i] = g;
    somme += g;
  }
  let n = 0, moy = 0, m2 = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = gris[i - w] + gris[i + w] + gris[i - 1] + gris[i + 1] - 4 * gris[i];
      n++;
      const d = lap - moy;
      moy += d / n;
      m2 += d * (lap - moy);
    }
  }
  return { nettete: n > 1 ? m2 / (n - 1) : 0, luminosite: somme / gris.length };
}

// base64 -> octets, sans dépendance (atob existe dans Hermes et Node).
export function base64VersOctets(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
