// Cœur du pipeline d'analyse. Fonctionne sous Deno (Edge Function) et sous Node 24 (tests locaux).
// Étapes : extraction par Claude vision (JSON strict) -> validation Zod -> vérifications en code
// -> garde-fou anti-hallucination sur le résumé.
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Analyse, Langue, ReponseAnalyse, Verification } from "./types.ts";

export const MODELE_PAR_DEFAUT = "claude-sonnet-5-5";

const LANGUES: Record<Langue, string> = {
  fr: "en français simple",
  ar: "en arabe standard très simple (phrases courtes)",
  darija: "en darija tunisienne, écrite en lettres arabes, comme on parle à la maison",
};

// Schéma envoyé à Claude (sorties structurées). Repris du prototype test-claude, renommé selon shared/types.ts.
const SCHEMA_JSON = {
  type: "object",
  additionalProperties: false,
  required: [
    "type", "emetteur", "resume", "importance", "dates", "numeros", "montants",
    "autres_chiffres", "pieges", "proposer_proche", "confiance",
  ],
  properties: {
    type: { type: "string", enum: ["facture", "ordonnance", "administratif", "banque", "autre"] },
    emetteur: { type: "string", description: "Qui a envoyé le document (STEG, SONEDE, médecin...). Vide si inconnu." },
    resume: { type: "string", description: "3 phrases maximum, à lire à voix haute, dans la langue demandée." },
    importance: { type: "string", enum: ["faible", "moyenne", "haute"] },
    dates: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["date", "quoi", "texte_original"],
        properties: {
          date: { type: "string", description: "Format AAAA-MM-JJ, vide si illisible" },
          quoi: { type: "string", description: "ex : date limite de paiement" },
          texte_original: { type: "string", description: "La date exactement comme écrite sur le document" },
        },
      },
    },
    numeros: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["numero", "qui"],
        properties: {
          numero: { type: "string", description: "Numéro de téléphone, uniquement les chiffres, tel qu'écrit" },
          qui: { type: "string", description: "À qui appartient ce numéro" },
        },
      },
    },
    montants: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["valeur", "devise", "pourquoi", "texte_original"],
        properties: {
          valeur: { type: "number" },
          devise: { type: "string", description: "ex : TND" },
          pourquoi: { type: "string", description: "ex : montant à payer" },
          texte_original: { type: "string", description: "Le montant exactement comme écrit" },
        },
      },
    },
    autres_chiffres: {
      type: "array",
      description: "Les autres nombres importants lus sur le document (consommation, quantité, durée...). Pas les montants ni les dates.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["quoi", "texte_original"],
        properties: {
          quoi: { type: "string" },
          texte_original: { type: "string", description: "Exactement comme écrit, ex : 312 kWh" },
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
    confiance: { type: "number", description: "Entre 0 et 1. Bas si la photo est floue, coupée ou si tu n'es pas sûr." },
  },
};

const AnalyseZ = z.object({
  type: z.enum(["facture", "ordonnance", "administratif", "banque", "autre"]),
  emetteur: z.string(),
  resume: z.string().min(1),
  importance: z.enum(["faible", "moyenne", "haute"]),
  dates: z.array(z.object({ date: z.string(), quoi: z.string(), texte_original: z.string() })),
  numeros: z.array(z.object({ numero: z.string(), qui: z.string() })),
  montants: z.array(z.object({ valeur: z.number(), devise: z.string(), pourquoi: z.string(), texte_original: z.string() })),
  autres_chiffres: z.array(z.object({ quoi: z.string(), texte_original: z.string() })),
  pieges: z.array(z.string()),
  proposer_proche: z.boolean(),
  confiance: z.number().min(0).max(1),
});

function promptSysteme(langue: Langue): string {
  return `Tu aides une personne qui ne sait pas lire à comprendre un document tunisien (facture STEG, SONEDE, ordonnance, courrier administratif, relevé bancaire...).
Règles :
- N'invente jamais une date, un montant ou un numéro. Si ce n'est pas lisible, ne le mets pas et baisse "confiance".
- Recopie les dates et montants tels qu'ils sont écrits dans "texte_original".
- Le champ "resume" est écrit ${LANGUES[langue]}, en 3 phrases maximum, sans jargon : ce que c'est, combien, avant quand.
- Dans "resume", écris les montants et les dates en chiffres (ex : 85.400 et 15/01/2027), jamais en lettres, avec le nom de la monnaie dans la langue du résumé.
- Chaque nombre cité dans "resume" doit aussi figurer dans "montants", "dates", "numeros" ou "autres_chiffres".
- Si la photo n'est pas un document ou est illisible, dis-le dans "resume" et mets "confiance" sous 0.3.${langue === "darija" ? DARIJA : ""}`;
}

// Le résumé darija est lu par une voix arabe : il doit être écrit comme on parle à Tunis, pas en arabe standard.
const DARIJA = `
Darija tunisienne pour "resume" et "pieges" :
- Phrases très courtes (10 mots maximum), mots de tous les jours.
- Vocabulaire : facture = فاتورة ; électricité = الضو ; eau = الماء ; payer = تخلّص ; paiement = الخلاص ; il faut = لازمك ; avant = قبل ;
  pénalité = خطية ; coupure = يقصّولك ; dernier délai = آخر أجل ; ceci = هاذي ; maintenant = توّا ; beaucoup = برشا ; appeler = كلّم ; de (possession) = متاع.
- Négation tunisienne : ما ... ش (ex : ما تنساش).
- Interdit (arabe standard) : يجب، عليك أن، هذه، سوف، لديك، الرجاء، حيث، قيمة، يرجى.
- Modèles de phrases (remplace les crochets par les vraies valeurs du document) :
  « هاذي فاتورة الضو متاع الستاغ. »
  « لازمك تخلّص [المبلغ] دينار قبل [التاريخ]. »
  « كان ما خلّصتش في الوقت، تنجم تجيك خطية. »`;

// ---------- Étape 2 : extraction par Claude ----------

export async function extraireAvecClaude(
  imageBase64: string,
  langue: Langue,
  cleApi: string,
  modele = MODELE_PAR_DEFAUT,
): Promise<{ brut: unknown; modele: string }> {
  const client = new Anthropic({ apiKey: cleApi });
  const response = await client.beta.messages.create({
    model: modele,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA_JSON } },
    system: promptSysteme(langue),
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
          { type: "text", text: "Analyse ce document." },
        ],
      },
    ],
  } as any);

  if (response.stop_reason === "refusal") throw new Error("Le modèle a refusé d'analyser cette image.");
  if (response.stop_reason === "max_tokens") throw new Error("Réponse coupée (max_tokens).");
  const texte = (response.content as any[])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { brut: JSON.parse(texte), modele: response.model };
}

// ---------- Étapes 3 et 5 : vérifications en code ----------

const CHIFFRES_ARABES: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "٫": ".", "٬": "",
};

function normaliserChiffres(t: string): string {
  return t.replace(/[٠-٩٫٬]/g, (c) => CHIFFRES_ARABES[c] ?? c);
}

function dateValide(iso: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Numéro tunisien : 8 chiffres, éventuellement précédé de 216 / +216 / 00216. Les numéros courts (ex : 1800) sont gardés.
function normaliserNumero(n: string): string | null {
  let c = normaliserChiffres(n).replace(/[^\d]/g, "");
  if (c.startsWith("00216")) c = c.slice(5);
  else if (c.startsWith("216") && c.length === 11) c = c.slice(3);
  if (c.length === 8 || (c.length >= 3 && c.length <= 5)) return c;
  return null;
}

// Toutes les "formes" acceptables d'un nombre extrait, pour comparer avec les chiffres cités dans le résumé.
function formesAutorisees(a: Analyse): Set<string> {
  const ok = new Set<string>();
  const ajouterTexte = (t: string) => {
    for (const m of normaliserChiffres(t).matchAll(/\d+/g)) ok.add(String(Number(m[0])));
  };
  for (const m of a.montants) {
    ajouterTexte(m.texte_original);
    ajouterTexte(String(m.valeur));
    ajouterTexte(m.valeur.toFixed(3)); // 85.4 -> 85.400 (millimes)
  }
  for (const d of a.dates) {
    ajouterTexte(d.texte_original);
    ajouterTexte(d.date);
  }
  for (const n of a.numeros) ajouterTexte(n.numero);
  for (const c of a.autres_chiffres) ajouterTexte(c.texte_original);
  // Petits nombres courants dans une phrase ("3 jours", "1 mois") : tolérés.
  for (let i = 0; i <= 31; i++) ok.add(String(i));
  return ok;
}

export function chiffresInconnus(resume: string, a: Analyse): string[] {
  const ok = formesAutorisees(a);
  const inconnus: string[] = [];
  for (const m of normaliserChiffres(resume).matchAll(/\d+/g)) {
    const v = String(Number(m[0]));
    if (!ok.has(v)) inconnus.push(m[0]);
  }
  return inconnus;
}

const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_TN = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function dateParlee(iso: string, langue: Langue): string {
  const [y, m, d] = iso.split("-").map(Number);
  return langue === "fr" ? `${d} ${MOIS_FR[m - 1]} ${y}` : `${d} ${MOIS_TN[m - 1]} ${y}`;
}

// Résumé de secours construit uniquement à partir des champs vérifiés : il ne peut pas inventer de chiffre.
export function resumeDeSecours(a: Analyse, langue: Langue): string {
  const montant = a.montants[0];
  const date = a.dates.find((d) => d.date) ?? null;
  const qui = a.emetteur && a.emetteur.length <= 12 ? ` (${a.emetteur})` : "";
  // Le dinar a 3 décimales (millimes) : 85.4 se dit 85.400
  const fmt = (m: Analyse["montants"][number]) => (m.devise === "TND" ? m.valeur.toFixed(3) : String(m.valeur));
  const parties: string[] = [];
  if (langue === "fr") {
    parties.push(`Ce document est de type ${a.type}${qui}.`);
    if (montant) parties.push(`Montant : ${fmt(montant)} ${montant.devise}, ${montant.pourquoi}.`);
    if (date) parties.push(`Date importante : ${dateParlee(date.date, langue)}, ${date.quoi}.`);
    if (a.confiance < 0.6) parties.push("Je ne suis pas sûr de tout. Montre ce papier à une personne de confiance.");
  } else {
    const typeAr: Record<Analyse["type"], string> = {
      facture: "فاتورة", ordonnance: "وصفة طبية", administratif: "ورقة إدارية", banque: "ورقة من البنك", autre: "ورقة",
    };
    parties.push(`هاذي ${typeAr[a.type]}${qui}.`);
    if (montant) parties.push(`المبلغ: ${fmt(montant)} ${montant.devise === "TND" ? "دينار" : montant.devise}.`);
    if (date) parties.push(`التاريخ المهم: ${dateParlee(date.date, langue)}.`);
    if (a.confiance < 0.6) parties.push("موش متأكد من كل شي، ورّي الورقة لشخص تثق فيه.");
  }
  return parties.join(" ");
}

export function verifier(brut: unknown, langue: Langue): { analyse: Analyse; verification: Verification } {
  const p = AnalyseZ.safeParse(brut);
  if (!p.success) throw new Error("JSON du modèle invalide : " + p.error.issues.map((i) => i.path.join(".")).join(", "));
  const a: Analyse = structuredClone(p.data);
  const avertissements: string[] = [];

  a.dates = a.dates.filter((d) => {
    if (d.date && !dateValide(d.date)) {
      avertissements.push(`date invalide retirée : ${d.date}`);
      return false;
    }
    return true;
  });
  a.numeros = a.numeros.flatMap((n) => {
    const c = normaliserNumero(n.numero);
    if (!c) {
      avertissements.push(`numéro non tunisien retiré : ${n.numero}`);
      return [];
    }
    return [{ ...n, numero: c }];
  });
  a.montants = a.montants.filter((m) => {
    if (!Number.isFinite(m.valeur) || m.valeur < 0) {
      avertissements.push(`montant invalide retiré : ${m.texte_original}`);
      return false;
    }
    return true;
  });
  if (avertissements.length) a.confiance = Math.min(a.confiance, 0.6);
  if (a.confiance < 0.5) a.proposer_proche = true;

  const inconnus = chiffresInconnus(a.resume, a);
  const resume_remplace = inconnus.length > 0;
  if (resume_remplace) a.resume = resumeDeSecours(a, langue);

  return { analyse: a, verification: { resume_remplace, chiffres_inconnus: inconnus, avertissements } };
}

export async function analyserDocument(
  imageBase64: string,
  langue: Langue,
  cleApi: string,
  modele?: string,
): Promise<ReponseAnalyse> {
  const debut = Date.now();
  const { brut, modele: utilise } = await extraireAvecClaude(imageBase64, langue, cleApi, modele);
  const { analyse, verification } = verifier(brut, langue);
  return { analyse, verification, modele: utilise, ms: Date.now() - debut };
}
