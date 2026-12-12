// Petit serveur local de test. Il garde la clé API sur ton PC :
// le téléphone envoie la photo ici, et ce serveur appelle Claude.
// Plus tard, ce même code deviendra la Supabase Edge Function.
import http from "node:http";
import os from "node:os";
import Anthropic from "@anthropic-ai/sdk";

const PORT = Number(process.env.PORT || 3001);
// Modèle utilisé. Tu peux mettre "claude-sonnet-5-5" pour payer environ 2 fois moins cher.
const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

const LANGUES = {
  fr: "en français simple",
  ar: "en arabe standard très simple (phrases courtes)",
  darija: "en darija tunisienne, écrite en lettres arabes, comme on parle à la maison",
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "type", "emetteur", "resume", "importance", "dates",
    "numeros", "montants", "pieges", "proposer_proche", "confiance",
  ],
  properties: {
    type: {
      type: "string",
      description:
        "facture_electricite, facture_eau, ordonnance, courrier_administratif, releve_bancaire, contrat ou autre",
    },
    emetteur: { type: "string", description: "Qui a envoyé le document (STEG, SONEDE, médecin...). Vide si inconnu." },
    resume: { type: "string", description: "3 phrases maximum, à lire à voix haute, dans la langue demandée." },
    importance: { type: "string", enum: ["faible", "moyenne", "haute"] },
    dates: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["libelle", "date", "texte_original"],
        properties: {
          libelle: { type: "string", description: "ex : date limite de paiement" },
          date: { type: "string", description: "Format AAAA-MM-JJ, vide si illisible" },
          texte_original: { type: "string", description: "La date exactement comme écrite sur le document" },
        },
      },
    },
    numeros: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["libelle", "numero"],
        properties: {
          libelle: { type: "string" },
          numero: { type: "string", description: "Uniquement les chiffres, tel qu'écrit" },
        },
      },
    },
    montants: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["libelle", "montant", "devise", "texte_original"],
        properties: {
          libelle: { type: "string" },
          montant: { type: "number" },
          devise: { type: "string", description: "ex : TND" },
          texte_original: { type: "string", description: "Le montant exactement comme écrit" },
        },
      },
    },
    pieges: {
      type: "array",
      items: { type: "string" },
      description: "Pénalités, frais cachés, engagements, coupure annoncée. Vide si rien.",
    },
    proposer_proche: {
      type: "boolean",
      description: "true si le document est important ou confus et qu'un proche de confiance devrait le voir",
    },
    confiance: {
      type: "number",
      description: "Entre 0 et 1. Bas si la photo est floue, coupée ou si tu n'es pas sûr.",
    },
  },
};

function systemPrompt(langue) {
  return `Tu aides une personne qui ne sait pas lire à comprendre un document tunisien (facture STEG, SONEDE, ordonnance, courrier administratif, relevé bancaire...).
Règles :
- N'invente jamais une date, un montant ou un numéro. Si ce n'est pas lisible, ne le mets pas et baisse "confiance".
- Recopie les dates et montants tels qu'ils sont écrits dans "texte_original".
- Le champ "resume" est écrit ${LANGUES[langue] || LANGUES.fr}, en 3 phrases maximum, sans jargon : ce que c'est, combien, avant quand.
- Si la photo n'est pas un document ou est illisible, dis-le dans "resume" et mets "confiance" sous 0.3.`;
}

const client = new Anthropic(); // lit ANTHROPIC_API_KEY dans le fichier .env

async function analyser(imageBase64, langue) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // si le modèle refuse, l'API réessaie sur un autre modèle
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: SCHEMA },
    },
    system: systemPrompt(langue),
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
          { type: "text", text: "Analyse ce document." },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("Claude a refusé d'analyser cette image.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Réponse coupée (max_tokens).");
  }
  const texte = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { analyse: JSON.parse(texte), usage: response.usage, model: response.model };
}

function lireBody(req) {
  return new Promise((resolve, reject) => {
    const morceaux = [];
    req.on("data", (c) => morceaux.push(c));
    req.on("end", () => resolve(Buffer.concat(morceaux).toString("utf8")));
    req.on("error", reject);
  });
}

function repondre(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return repondre(res, 204, {});
  if (req.method === "GET" && req.url === "/health") {
    return repondre(res, 200, { ok: true, model: MODEL, cle_presente: Boolean(process.env.ANTHROPIC_API_KEY) });
  }
  if (req.method === "POST" && req.url === "/analyze") {
    const debut = Date.now();
    try {
      const { imageBase64, langue = "fr" } = JSON.parse(await lireBody(req));
      if (!imageBase64) return repondre(res, 400, { erreur: "imageBase64 manquant" });
      if (!process.env.ANTHROPIC_API_KEY) {
        return repondre(res, 500, { erreur: "Clé API vide : remplis ANTHROPIC_API_KEY dans test-claude/.env puis relance." });
      }
      const resultat = await analyser(imageBase64, langue);
      const ms = Date.now() - debut;
      console.log(`[analyse] ${ms} ms, ${resultat.usage.input_tokens} tokens entrée, ${resultat.usage.output_tokens} sortie, type=${resultat.analyse.type}`);
      return repondre(res, 200, { ...resultat, ms });
    } catch (e) {
      const message = e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : String(e?.message || e);
      console.error("[erreur]", message);
      return repondre(res, 500, { erreur: message, ms: Date.now() - debut });
    }
  }
  repondre(res, 404, { erreur: "route inconnue" });
});

server.listen(PORT, "0.0.0.0", () => {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => i.address);
  console.log(`Serveur Claude prêt sur le port ${PORT} (modèle ${MODEL})`);
  console.log(`Adresses du PC : ${ips.join(", ") || "aucune"}`);
  if (!process.env.ANTHROPIC_API_KEY) console.log("ATTENTION : ANTHROPIC_API_KEY est vide dans .env");
});
