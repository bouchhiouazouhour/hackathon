// Edge Function "analyse" : reçoit une photo (base64), renvoie une Analyse vérifiée (voir shared/types.ts).
// Déployée avec --no-verify-jwt : la protection est un secret simple dans l'en-tête x-app-secret,
// car les clés sb_publishable ne sont pas des JWT.
import { analyserDocument } from "../_shared/pipeline.ts";
import type { Langue } from "../_shared/types.ts";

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
const TAILLE_MAX = 6_000_000; // ~4,5 Mo d'image en base64

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json(405, { erreur: "POST uniquement" });

  const secret = Deno.env.get("APP_SECRET");
  if (!secret || req.headers.get("x-app-secret") !== secret) return json(401, { erreur: "non autorisé" });

  const cle = Deno.env.get("ANTHROPIC_API_KEY");
  if (!cle) return json(500, { erreur: "ANTHROPIC_API_KEY absente des secrets Supabase" });

  let corps: { imageBase64?: string; langue?: string };
  try {
    corps = await req.json();
  } catch {
    return json(400, { erreur: "corps JSON invalide" });
  }
  const image = corps.imageBase64;
  if (!image) return json(400, { erreur: "imageBase64 manquant" });
  if (image.length > TAILLE_MAX) return json(413, { erreur: "image trop lourde, redimensionne-la à 1568 px" });
  const langue = (LANGUES as string[]).includes(corps.langue ?? "") ? (corps.langue as Langue) : "darija";

  try {
    const resultat = await analyserDocument(image, langue, cle, Deno.env.get("CLAUDE_MODEL") || undefined);
    console.log(`[analyse] ${resultat.ms} ms, type=${resultat.analyse.type}, remplace=${resultat.verification.resume_remplace}`);
    return json(200, resultat);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[analyse] erreur", message);
    return json(502, { erreur: message });
  }
});
