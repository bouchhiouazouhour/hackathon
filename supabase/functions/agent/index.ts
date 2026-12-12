// Edge Function "agent" : agent d'entrée (voir _shared/agent.ts).
// Même protection que "analyse" (en-tête x-app-secret). Si l'agent échoue, repli sur l'analyse simple.
import { analyseDeRepli, lancerAgent } from "../_shared/agent.ts";
import type { EntreeHistorique, Langue, Qualite } from "../_shared/types.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-app-secret, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, corps: unknown) {
  return new Response(JSON.stringify(corps), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

const LANGUES: Langue[] = ["darija", "ar", "fr"];
const TAILLE_MAX = 6_000_000;

function qualiteValide(q: any): Qualite | undefined {
  if (!q || !Number.isFinite(q.nettete) || !Number.isFinite(q.luminosite)) return undefined;
  return { nettete: Number(q.nettete), luminosite: Number(q.luminosite) };
}

function historiqueValide(h: any): EntreeHistorique[] {
  if (!Array.isArray(h)) return [];
  return h
    .filter((x) => x && typeof x.emetteur === "string" && /^\d{4}-\d{2}-\d{2}$/.test(String(x.date_limite)))
    .slice(0, 30)
    .map((x) => ({ emetteur: x.emetteur.slice(0, 60), date_limite: x.date_limite }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json(405, { erreur: "POST uniquement" });

  const secret = Deno.env.get("APP_SECRET");
  if (!secret || req.headers.get("x-app-secret") !== secret) return json(401, { erreur: "non autorisé" });

  const cle = Deno.env.get("ANTHROPIC_API_KEY");
  if (!cle) return json(500, { erreur: "ANTHROPIC_API_KEY absente des secrets Supabase" });

  let corps: any;
  try {
    corps = await req.json();
  } catch {
    return json(400, { erreur: "corps JSON invalide" });
  }
  const image = corps?.imageBase64;
  if (!image) return json(400, { erreur: "imageBase64 manquant" });
  if (image.length > TAILLE_MAX) return json(413, { erreur: "image trop lourde, redimensionne-la à 1568 px" });
  const langue = (LANGUES as string[]).includes(corps.langue ?? "") ? (corps.langue as Langue) : "darija";
  const entree = { imageBase64: image, langue, qualite: qualiteValide(corps.qualite), historique: historiqueValide(corps.historique) };
  const opts = { modeleExtraction: Deno.env.get("CLAUDE_MODEL") || undefined, modeleAgent: Deno.env.get("CLAUDE_MODEL_AGENT") || undefined };

  try {
    const r = await lancerAgent(entree, cle, opts);
    console.log(`[agent] ${r.ms} ms, statut=${r.statut}, actions=${r.actions.map((a) => a.type).join(",")} | ${r.etapes.join(" | ")}`);
    return json(200, r);
  } catch (e) {
    const cause = e instanceof Error ? e.message : String(e);
    console.error("[agent] échec, repli sur l'analyse simple :", cause);
    try {
      return json(200, await analyseDeRepli(entree, cle, opts, cause));
    } catch (e2) {
      const message = e2 instanceof Error ? e2.message : String(e2);
      console.error("[agent] repli en échec :", message);
      return json(502, { erreur: message });
    }
  }
});
