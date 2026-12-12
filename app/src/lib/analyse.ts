// Photo -> redimensionnement 1568 px + mesure de netteté -> fonction Supabase "agent" -> ReponseAgent.
// Si l'agent ne répond pas, repli sur la fonction "analyse" et des actions calculées sur le téléphone.
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ActionProposee, EntreeHistorique, Langue, Qualite, ReponseAgent, ReponseAnalyse } from "@shared/types";
import mock from "@shared/mock.json";
import { APP_SECRET, MODE_MOCK, URL_AGENT, URL_ANALYSE } from "./config";
import { base64VersOctets, mesurerQualiteJpeg } from "./qualite";
import { lireRappels } from "./stockage";
import { dateLimite, rappelsActifs } from "./rappels";

export type Photo = { uri: string; base64: string; qualite?: Qualite };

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
  return { uri: saved.uri, base64: saved.base64 ?? "", qualite: await mesurer(a.uri) };
}

// Netteté et luminosité sur une vignette de 512 px (même réglage que la calibration). Sans IA, ~100 ms.
async function mesurer(uri: string): Promise<Qualite | undefined> {
  try {
    const v = await ImageManipulator.manipulate(uri).resize({ width: 512 }).renderAsync();
    const s = await v.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    return s.base64 ? mesurerQualiteJpeg(base64VersOctets(s.base64)) : undefined;
  } catch (e) {
    console.warn("mesure qualité impossible", e);
    return undefined; // l'agent fera sans
  }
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

// Historique local envoyé à l'agent : rappels encore prévus (émetteur + date limite). Rien d'autre ne sort du téléphone.
async function historique(): Promise<EntreeHistorique[]> {
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const maintenant = new Date().toISOString();
  const vus = new Map<string, EntreeHistorique>();
  for (const r of await lireRappels()) {
    // Seuls les rappels encore à venir comptent (un rappel de démo déjà sonné ne bloque pas le suivant).
    if (r.statut !== "prevu" || r.date_limite < aujourdHui || r.date_rappel <= maintenant) continue;
    const emetteur = r.emetteur ?? r.titre;
    vus.set(`${emetteur}|${r.date_limite}`, { emetteur, date_limite: r.date_limite });
  }
  return [...vus.values()].slice(0, 30);
}

// Actions calculées sur le téléphone (repli ou mode mock) : même règle que l'agent.
export function actionsLocales(a: ReponseAnalyse["analyse"], hist: EntreeHistorique[] = []): ActionProposee[] {
  const actions: ActionProposee[] = [];
  const limite = dateLimite(a);
  if (limite) {
    const deja = hist.some((h) => h.date_limite === limite.date && h.emetteur.toLowerCase() === a.emetteur.toLowerCase());
    actions.push({
      type: "rappel", strategie: a.importance === "haute" || a.pieges.length > 0 ? "renforcee" : "simple",
      date_limite: limite.date, dates: [], deja_programme: deja, raison: "",
    });
  }
  if (a.numeros[0]) actions.push({ type: "appel", numero: a.numeros[0].numero, qui: a.numeros[0].qui, raison: "" });
  if (a.proposer_proche) actions.push({ type: "partage", raison: "" });
  return actions;
}

export async function lancerAgent(photo: Photo, langue: Langue): Promise<ReponseAgent> {
  const debut = Date.now();
  const hist = await historique();
  if (!MODE_MOCK) {
    const controle = new AbortController();
    const minuteur = setTimeout(() => controle.abort(), 40_000);
    try {
      const r = await fetch(URL_AGENT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-app-secret": APP_SECRET },
        body: JSON.stringify({ imageBase64: photo.base64, langue, qualite: photo.qualite, historique: hist }),
        signal: controle.signal,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.erreur ?? `Erreur ${r.status}`);
      return data as ReponseAgent;
    } catch (e) {
      console.warn("agent indisponible, repli sur l'analyse simple", e);
    } finally {
      clearTimeout(minuteur);
    }
  }
  // Repli (ou mock) : analyse simple + actions locales.
  const resultat = await analyser(photo, langue);
  return {
    statut: "ok", message: resultat.analyse.resume, resultat, actions: actionsLocales(resultat.analyse, hist),
    etapes: ["repli côté app"], ms: Date.now() - debut, repli: true,
  };
}

// Le document affiché, partagé entre les écrans (en mémoire vive ; l'historique, lui, est dans historique.ts).
export const memoire: {
  dernier: ReponseAnalyse | null;
  actions: ActionProposee[];
  intro?: string; // phrase lue avant le résumé (ex : document déjà vu)
  docId?: string; // identifiant du document, attaché aux rappels créés
} = { dernier: null, actions: [] };

// Prépare l'écran résultat. Si des rappels sont déjà programmés pour ce document, on ne les repropose pas.
export async function afficherDocument(resultat: ReponseAnalyse, actions: ActionProposee[], docId: string, intro?: string) {
  const actifs = await rappelsActifs(docId);
  memoire.dernier = resultat;
  memoire.docId = docId;
  memoire.intro = intro;
  memoire.actions = actifs.length
    ? actions.map((x) => (x.type === "rappel" ? { ...x, deja_programme: true, dates: [] } : x))
    : actions;
}
