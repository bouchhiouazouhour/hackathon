// Calibre les seuils de netteté : mesure une photo nette et des versions floutées / assombries.
// Usage : node scripts/test-qualite.ts <dossier contenant des .jpg en 512 px de large>
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { mesurerQualiteJpeg } from "../app/src/lib/qualite.ts";
import { verdictQualite } from "../supabase/functions/_shared/agent.ts";

const dossier = process.argv[2];
for (const f of readdirSync(dossier).filter((x) => x.endsWith(".jpg")).sort()) {
  const t0 = Date.now();
  const q = mesurerQualiteJpeg(new Uint8Array(readFileSync(join(dossier, f))));
  console.log(f.padEnd(28), "netteté", q.nettete.toFixed(0).padStart(6), "lum", q.luminosite.toFixed(0).padStart(4), "->", verdictQualite(q).verdict, `${Date.now() - t0} ms`);
}
