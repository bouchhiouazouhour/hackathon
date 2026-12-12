// Teste le pipeline complet sur une vraie photo, avec ta clé Claude, sans Supabase.
// Lancer : npm run test:analyse -- chemin\vers\photo.jpg [darija|ar|fr]
// La clé est lue dans hackathon/.env (ANTHROPIC_API_KEY=...), fichier ignoré par git.
import { readFileSync } from "node:fs";
import { analyserDocument } from "../supabase/functions/_shared/pipeline.ts";
import type { Langue } from "../shared/types.ts";

const [chemin, langue = "darija"] = process.argv.slice(2);
if (!chemin) {
  console.error("Usage : npm run test:analyse -- photo.jpg [darija|ar|fr]");
  process.exit(1);
}
const cle = process.env.ANTHROPIC_API_KEY;
if (!cle) {
  console.error("ANTHROPIC_API_KEY manquante dans hackathon/.env");
  process.exit(1);
}
const image = readFileSync(chemin).toString("base64");
const r = await analyserDocument(image, langue as Langue, cle, process.env.CLAUDE_MODEL || undefined);
console.log(JSON.stringify(r, null, 2));
