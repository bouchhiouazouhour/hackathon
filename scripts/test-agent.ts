// Test local de l'agent d'entrée (même code que l'Edge Function), comparé à l'analyse simple.
// Usage : node --env-file=.env scripts/test-agent.ts <photo.jpg> <vignette-512.jpg> [langue] [historique.json] [--sans-base]
import { readFileSync } from "node:fs";
import { lancerAgent } from "../supabase/functions/_shared/agent.ts";
import { analyserDocument } from "../supabase/functions/_shared/pipeline.ts";
import { mesurerQualiteJpeg } from "../app/src/lib/qualite.ts";

const [photo, vignette, langue = "darija", hist] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const sansBase = process.argv.includes("--sans-base");
const cle = process.env.ANTHROPIC_API_KEY!;
const image = readFileSync(photo).toString("base64");
const qualite = mesurerQualiteJpeg(new Uint8Array(readFileSync(vignette)));
const historique = hist ? JSON.parse(readFileSync(hist, "utf8")) : [];

if (!sansBase) {
  const t = Date.now();
  await analyserDocument(image, langue as any, cle, process.env.CLAUDE_MODEL);
  console.log(`AVANT (analyse simple) : ${Date.now() - t} ms`);
}
const t = Date.now();
const r = await lancerAgent({ imageBase64: image, langue: langue as any, qualite, historique }, cle, { modeleExtraction: process.env.CLAUDE_MODEL });
console.log(`APRÈS (agent) : ${Date.now() - t} ms`);
console.log(JSON.stringify({ emetteur: r.resultat?.analyse.emetteur, statut: r.statut, motif: r.motif, message: r.message, actions: r.actions, etapes: r.etapes, qualite }, null, 2));
