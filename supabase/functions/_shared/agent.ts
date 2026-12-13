// Agent d'entrée : une boucle d'appel d'outils de Claude, plafonnée à 4 étapes.
// Le modèle décide QUOI faire (reprendre la photo, extraire, proposer rappel / appel / partage).
// Le code garde la main sur tout ce qui compte : seuils de qualité, Zod, garde-fou anti-hallucination,
// calcul des dates de rappel, vérification que le numéro existe sur le document.
// Aucune action n'est exécutée ici : l'app demande toujours le ✓ de l'utilisateur.
import Anthropic from "@anthropic-ai/sdk";
import { analyserDocument } from "./pipeline.ts";
import type {
  ActionProposee, Analyse, EntreeHistorique, Langue, MotifReprise, Qualite, ReponseAgent, ReponseAnalyse,
} from "./types.ts";

export const MODELE_AGENT = "claude-haiku-5-5";
const MAX_ETAPES = 4;

// Seuils calibrés sur des photos de test (scripts/test-qualite.ts). Vignette de 512 px de large.
export const SEUILS = { netteteMin: 20, netteteDouteuse: 100, luminositeMin: 40 };

export function verdictQualite(q?: Qualite): { verdict: "ok" | "douteuse" | "floue" | "sombre" | "inconnue"; detail: string } {
  if (!q) return { verdict: "inconnue", detail: "pas de mesure envoyée par le téléphone" };
  if (q.luminosite < SEUILS.luminositeMin) return { verdict: "sombre", detail: `luminosité ${Math.round(q.luminosite)}/255` };
  if (q.nettete < SEUILS.netteteMin) return { verdict: "floue", detail: `netteté ${Math.round(q.nettete)}` };
  if (q.nettete < SEUILS.netteteDouteuse) return { verdict: "douteuse", detail: `netteté ${Math.round(q.nettete)}` };
  return { verdict: "ok", detail: `netteté ${Math.round(q.nettete)}, luminosité ${Math.round(q.luminosite)}` };
}

// Phrases de reprise écrites en code (pas par le modèle). Darija à faire relire par l'équipe.
const REPRISE: Record<MotifReprise, Record<Langue, string>> = {
  floue: {
    darija: "التصويرة مش واضحة. ثبّت التليفون مليح وعاود صوّر الورقة.",
    ar: "الصورة غير واضحة. ثبّت الهاتف وأعد تصوير الورقة.",
    fr: "La photo est floue. Tiens bien le téléphone et reprends la photo.",
  },
  sombre: {
    darija: "التصويرة مظلمة برشا. صوّر الورقة في بلاصة فيها ضو.",
    ar: "الصورة مظلمة. صوّر الورقة في مكان فيه ضوء.",
    fr: "La photo est trop sombre. Reprends-la dans un endroit éclairé.",
  },
  coupee: {
    darija: "الورقة مقصوصة في التصويرة. بعّد التليفون شوية باش تدخل الورقة الكل.",
    ar: "الورقة مقطوعة في الصورة. أبعد الهاتف قليلا لتظهر الورقة كاملة.",
    fr: "Le papier est coupé sur la photo. Recule un peu pour qu'il entre en entier.",
  },
  pas_document: {
    darija: "ما لقيتش ورقة في التصويرة. صوّر الورقة اللي تحب تفهمها.",
    ar: "لم أجد وثيقة في الصورة. صوّر الورقة التي تريد فهمها.",
    fr: "Je ne vois pas de document sur la photo. Photographie le papier à comprendre.",
  },
  page_manquante: {
    darija: "يظهرلي فما صفحة أخرى. صوّر الصفحة الثانية زادة.",
    ar: "يبدو أن هناك صفحة أخرى. صوّر الصفحة الثانية أيضا.",
    fr: "Il semble manquer une page. Photographie aussi l'autre page.",
  },
};

const RAISON_DEFAUT: Record<"rappel" | "appel" | "partage", Record<Langue, string>> = {
  rappel: { darija: "باش ما تنساش آخر أجل.", ar: "حتى لا تنسى آخر أجل.", fr: "Pour ne pas oublier la date limite." },
  appel: { darija: "تنجم تكلمهم كان عندك سؤال.", ar: "يمكنك الاتصال بهم إن كان لديك سؤال.", fr: "Tu peux les appeler si tu as une question." },
  partage: { darija: "خلّي شخص تثق فيه يشوف الورقة.", ar: "اجعل شخصا تثق به يرى الورقة.", fr: "Montre ce papier à une personne de confiance." },
};

const NOM_LANGUE: Record<Langue, string> = { darija: "darija tunisienne en lettres arabes", ar: "arabe très simple", fr: "français simple" };

// ---------- Outils ----------
// Pas de strict: true : mesuré +1,3 s par appel sur Haiku. Les entrées sont validées en code dans executer().

const TOOLS = [
  {
    name: "check_image_quality",
    description: "Donne le verdict de qualité de la photo (netteté, luminosité), mesuré sur le téléphone sans IA. Rapide.",
    input_schema: { type: "object", additionalProperties: false, properties: {}, required: [] },
  },
  {
    name: "extract_document_data",
    description:
      "Lit le document sur la photo et renvoie les données vérifiées : type, émetteur, importance, dates, numéros, montants, pièges, confiance. Le résumé vocal est déjà prêt et vérifié.",
    input_schema: { type: "object", additionalProperties: false, properties: {}, required: [] },
  },
  {
    name: "ask_retake",
    description: "Demande à la personne de reprendre la photo. Termine le travail. À utiliser si la photo est floue, sombre, coupée, si ce n'est pas un document, ou s'il manque clairement une page.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: { motif: { type: "string", enum: ["floue", "sombre", "coupee", "pas_document", "page_manquante"] } },
      required: ["motif"],
    },
  },
  {
    name: "propose_reminders",
    description:
      "Propose des rappels avant une date limite lue sur le document. Stratégie 'renforcee' (3 jours avant, la veille et le jour même) s'il y a une pénalité, une coupure ou un enjeu fort ; sinon 'simple' (la veille). Ne l'appelle pas s'il n'y a aucune date limite future. Le code calcule les dates et vérifie l'historique.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        date_limite: { type: "string", description: "AAAA-MM-JJ, recopiée d'une date extraite" },
        strategie: { type: "string", enum: ["renforcee", "simple"] },
        raison: { type: "string", description: "Une phrase courte, dans la langue de la personne, sans aucun chiffre" },
      },
      required: ["date_limite", "strategie", "raison"],
    },
  },
  {
    name: "propose_call",
    description: "Propose d'appeler un numéro lu sur le document (service client, médecin...). Seulement si c'est utile.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        numero: { type: "string", description: "Recopié d'un numéro extrait" },
        raison: { type: "string", description: "Une phrase courte, dans la langue de la personne, sans aucun chiffre" },
      },
      required: ["numero", "raison"],
    },
  },
  {
    name: "propose_share",
    description: "Propose de montrer le document à un proche de confiance (document important, confus, ou confiance basse). Jamais envoyé automatiquement.",
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: { raison: { type: "string", description: "Une phrase courte, dans la langue de la personne, sans aucun chiffre" } },
      required: ["raison"],
    },
  },
];

const TERMINAUX = new Set(["ask_retake", "propose_reminders", "propose_call", "propose_share"]);

function systeme(langue: Langue, aujourdhui: string): string {
  return `Tu es l'agent d'entrée d'une app qui lit les papiers à voix haute pour des personnes qui ne savent pas lire, en Tunisie.
Aujourd'hui : ${aujourdhui}. Langue de la personne : ${NOM_LANGUE[langue]}.
Ton travail, en 2 tours au plus :
1. Premier tour : appelle check_image_quality ET extract_document_data en parallèle. Exception : si les mesures fournies disent "floue" ou "sombre", appelle seulement ask_retake.
2. Deuxième tour, avec les données extraites : si confiance < 0.3 ou si ce n'est pas un document, appelle ask_retake. Sinon appelle en parallèle les propositions utiles :
   - propose_reminders s'il existe une date limite future (stratégie renforcee si pénalité, coupure ou importance haute, sinon simple). Si l'historique montre déjà un rappel pour le même émetteur et la même date, propose quand même : le code le signalera.
   - propose_call si un numéro utile existe (service client, médecin).
   - propose_share si proposer_proche est vrai ou si le document est important et compliqué.
   Ne propose rien d'inutile. N'invente aucune date ni aucun numéro : recopie ceux de l'extraction.
Les champs "raison" sont une phrase courte, dans la langue de la personne, sans aucun chiffre. N'écris pas d'autre texte.`;
}

// ---------- Exécution ----------

type Contexte = {
  langue: Langue;
  aujourdhui: string;
  qualite?: Qualite;
  historique: EntreeHistorique[];
  extraction: () => Promise<ReponseAnalyse>;
  resultat?: ReponseAnalyse;
  actions: ActionProposee[];
  reprise?: MotifReprise;
};

function raisonSure(r: string, type: "rappel" | "appel" | "partage", langue: Langue): string {
  const t = (r ?? "").trim();
  // Garde-fou : aucune raison ne doit contenir de chiffre (on ne lit à voix haute que des chiffres vérifiés).
  if (!t || /[0-9٠-٩]/.test(t) || t.length > 160) return RAISON_DEFAUT[type][langue];
  return t;
}

function decaler(iso: string, jours: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - jours)).toISOString().slice(0, 10);
}

export function joursDeRappel(dateLimite: string, strategie: "renforcee" | "simple", aujourdhui: string): string[] {
  const ecarts = strategie === "renforcee" ? [3, 1, 0] : [1];
  const jours = ecarts.map((e) => decaler(dateLimite, e)).filter((j) => j >= aujourdhui);
  // Date limite très proche : au moins un rappel, le jour même.
  return jours.length ? jours : dateLimite >= aujourdhui ? [aujourdhui] : [];
}

// "STEG" et "STEG - Société Tunisienne de l'Électricité" désignent le même émetteur.
function memeEmetteur(a: string, b: string): boolean {
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, "");
  const x = n(a), y = n(b);
  if (x.length < 3 || y.length < 3) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  // Un mot significatif en commun (ex : "électricité"), accents retirés.
  const mots = (s: string) =>
    new Set(s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z؀-ۿ]+/).filter((m) => m.length >= 5));
  const mx = mots(a);
  for (const m of mots(b)) if (mx.has(m)) return true;
  return false;
}

function resumeExtraction(r: ReponseAnalyse, historique: EntreeHistorique[]) {
  const a = r.analyse;
  return {
    type: a.type,
    emetteur: a.emetteur,
    importance: a.importance,
    confiance: a.confiance,
    dates: a.dates.map((d) => ({ date: d.date, quoi: d.quoi })),
    numeros: a.numeros,
    montants: a.montants.map((m) => ({ valeur: m.valeur, devise: m.devise, pourquoi: m.pourquoi })),
    pieges: a.pieges,
    proposer_proche: a.proposer_proche,
    resume_deja_verifie: true,
    deja_vu_dans_historique: historique.filter((h) => memeEmetteur(h.emetteur, a.emetteur)),
  };
}

async function executer(nom: string, entree: any, ctx: Contexte): Promise<{ contenu: unknown; erreur?: boolean }> {
  switch (nom) {
    case "check_image_quality":
      return { contenu: verdictQualite(ctx.qualite) };

    case "extract_document_data": {
      ctx.resultat = await ctx.extraction();
      return { contenu: resumeExtraction(ctx.resultat, ctx.historique) };
    }

    case "ask_retake": {
      const motifs: MotifReprise[] = ["floue", "sombre", "coupee", "pas_document", "page_manquante"];
      ctx.reprise = motifs.includes(entree?.motif) ? entree.motif : "floue";
      return { contenu: { ok: true } };
    }

    case "propose_reminders": {
      const a = ctx.resultat?.analyse;
      if (!a) return { contenu: "Appelle d'abord extract_document_data.", erreur: true };
      const limite = String(entree?.date_limite ?? "");
      if (!a.dates.some((d) => d.date === limite)) return { contenu: "Cette date n'est pas dans l'extraction.", erreur: true };
      if (limite < ctx.aujourdhui) return { contenu: "Cette date est déjà passée : pas de rappel.", erreur: true };
      // L'enjeu est vérifié en code : 'renforcee' seulement s'il y a un piège ou une importance haute.
      let strategie: "renforcee" | "simple" = entree?.strategie === "renforcee" ? "renforcee" : "simple";
      if (strategie === "renforcee" && !(a.pieges.length > 0 || a.importance === "haute")) strategie = "simple";
      const deja = ctx.historique.some((h) => h.date_limite === limite && memeEmetteur(h.emetteur, a.emetteur));
      const dates = deja ? [] : joursDeRappel(limite, strategie, ctx.aujourdhui);
      ctx.actions = ctx.actions.filter((x) => x.type !== "rappel");
      ctx.actions.push({
        type: "rappel", strategie, date_limite: limite, dates, deja_programme: deja,
        raison: raisonSure(entree?.raison, "rappel", ctx.langue),
      });
      return { contenu: { ok: true, strategie, dates, deja_programme: deja } };
    }

    case "propose_call": {
      const a = ctx.resultat?.analyse;
      if (!a) return { contenu: "Appelle d'abord extract_document_data.", erreur: true };
      const chiffres = String(entree?.numero ?? "").replace(/[^\d]/g, "");
      const trouve = a.numeros.find((n) => n.numero === chiffres || chiffres.endsWith(n.numero));
      if (!trouve) return { contenu: "Ce numéro n'est pas dans l'extraction.", erreur: true };
      ctx.actions = ctx.actions.filter((x) => x.type !== "appel");
      ctx.actions.push({ type: "appel", numero: trouve.numero, qui: trouve.qui, raison: raisonSure(entree?.raison, "appel", ctx.langue) });
      return { contenu: { ok: true } };
    }

    case "propose_share": {
      ctx.actions = ctx.actions.filter((x) => x.type !== "partage");
      ctx.actions.push({ type: "partage", raison: raisonSure(entree?.raison, "partage", ctx.langue) });
      return { contenu: { ok: true } };
    }
  }
  return { contenu: `Outil inconnu : ${nom}`, erreur: true };
}

// Actions par défaut, calculées sans IA. Servent au repli si l'agent échoue.
export function actionsParDefaut(a: Analyse, langue: Langue, aujourdhui: string, historique: EntreeHistorique[] = []): ActionProposee[] {
  const actions: ActionProposee[] = [];
  const limite = a.dates.filter((d) => d.date && d.date >= aujourdhui).sort((x, y) => x.date.localeCompare(y.date))[0];
  if (limite) {
    const strategie = a.pieges.length > 0 || a.importance === "haute" ? "renforcee" : "simple";
    const deja = historique.some((h) => h.date_limite === limite.date && memeEmetteur(h.emetteur, a.emetteur));
    actions.push({
      type: "rappel", strategie, date_limite: limite.date, deja_programme: deja,
      dates: deja ? [] : joursDeRappel(limite.date, strategie, aujourdhui), raison: RAISON_DEFAUT.rappel[langue],
    });
  }
  if (a.numeros[0]) actions.push({ type: "appel", numero: a.numeros[0].numero, qui: a.numeros[0].qui, raison: RAISON_DEFAUT.appel[langue] });
  if (a.proposer_proche) actions.push({ type: "partage", raison: RAISON_DEFAUT.partage[langue] });
  return actions;
}

// Date du jour à Tunis (UTC+1, pas d'heure d'été).
export function aujourdhuiTunis(): string {
  return new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
}

export type OptionsAgent = { modeleAgent?: string; modeleExtraction?: string; aujourdhui?: string };

export async function lancerAgent(
  req: { imageBase64: string; langue: Langue; qualite?: Qualite; historique?: EntreeHistorique[] },
  cleApi: string,
  opts: OptionsAgent = {},
): Promise<ReponseAgent> {
  const debut = Date.now();
  const aujourdhui = opts.aujourdhui ?? aujourdhuiTunis();
  const historique = (req.historique ?? []).slice(0, 30);
  const qualite = verdictQualite(req.qualite);

  // Extraction lancée tout de suite si la photo semble bonne (gain de latence) :
  // l'agent la récupère quand il appelle extract_document_data. Sinon, lancée à la demande.
  let enCours: Promise<ReponseAnalyse> | null = null;
  const extraction = () => (enCours ??= analyserDocument(req.imageBase64, req.langue, cleApi, opts.modeleExtraction));
  if (qualite.verdict !== "floue" && qualite.verdict !== "sombre") extraction().catch(() => {}); // erreur relue plus tard

  const ctx: Contexte = { langue: req.langue, aujourdhui, qualite: req.qualite, historique, extraction, actions: [] };
  const etapes: string[] = [];
  const client = new Anthropic({ apiKey: cleApi });
  const messages: any[] = [
    {
      role: "user",
      content: `Mesures de la photo : ${qualite.verdict} (${qualite.detail}).
Historique local (rappels déjà programmés) : ${historique.length ? JSON.stringify(historique) : "aucun"}.`,
    },
  ];

  let propositionsFaites = false;
  for (let etape = 1; etape <= MAX_ETAPES; etape++) {
    const t0 = Date.now();
    const r = await client.messages.create({
      model: opts.modeleAgent ?? MODELE_AGENT,
      max_tokens: 4000,
      output_config: { effort: "low" },
      thinking: { type: "disabled" }, // Haiku 5.5 l'accepte à effort <= high : décisions simples, latence avant tout
      system: systeme(req.langue, aujourdhui),
      tools: TOOLS,
      messages,
    } as any);
    if (r.stop_reason === "refusal") throw new Error("agent : refus du modèle");
    if (r.stop_reason === "max_tokens") throw new Error("agent : réponse coupée");

    const appels = (r.content as any[]).filter((b) => b.type === "tool_use");
    etapes.push(`${etape}: ${appels.map((a) => a.name).join(" + ") || "fin"} (${Date.now() - t0} ms modèle)`);
    if (r.stop_reason !== "tool_use" || appels.length === 0) break;
    messages.push({ role: "assistant", content: r.content });

    const resultats = await Promise.all(
      appels.map(async (a) => {
        try {
          const { contenu, erreur } = await executer(a.name, a.input, ctx);
          return { type: "tool_result", tool_use_id: a.id, content: typeof contenu === "string" ? contenu : JSON.stringify(contenu), is_error: !!erreur };
        } catch (e) {
          if (a.name === "extract_document_data") throw e; // extraction impossible : repli complet
          return { type: "tool_result", tool_use_id: a.id, content: String(e instanceof Error ? e.message : e), is_error: true };
        }
      }),
    );

    if (ctx.reprise) break;
    if (appels.some((a) => a.name.startsWith("propose_"))) propositionsFaites = true;
    // Fin quand tous les outils du tour sont terminaux et ont réussi.
    if (appels.every((a) => TERMINAUX.has(a.name)) && resultats.every((x) => !x.is_error)) break;
    messages.push({ role: "user", content: resultats });
  }

  if (ctx.reprise) {
    return {
      statut: "reprendre", motif: ctx.reprise, message: REPRISE[ctx.reprise][req.langue],
      actions: [], etapes, ms: Date.now() - debut, repli: false,
    };
  }
  // L'agent s'est arrêté sans extraire : on extrait quand même (le code ne laisse pas la personne sans réponse).
  if (!ctx.resultat) {
    ctx.resultat = await extraction();
    etapes.push("extraction forcée par le code");
  }
  if (!propositionsFaites) {
    ctx.actions = actionsParDefaut(ctx.resultat.analyse, req.langue, aujourdhui, historique);
    etapes.push("actions par défaut (code)");
  } else {
    // Filet de sécurité : si l'agent oublie un rappel (date limite future) ou un appel (numéro lu), le code l'ajoute.
    const manquantes = actionsParDefaut(ctx.resultat.analyse, req.langue, aujourdhui, historique)
      .filter((d) => !ctx.actions.some((x) => x.type === d.type));
    if (manquantes.length) {
      ctx.actions = [...manquantes, ...ctx.actions];
      etapes.push(`ajouté par le code : ${manquantes.map((x) => x.type).join(",")}`);
    }
  }
  return {
    statut: "ok", message: ctx.resultat.analyse.resume, resultat: ctx.resultat,
    actions: ctx.actions, etapes, ms: Date.now() - debut, repli: false,
  };
}

// Repli : analyse simple + actions calculées en code. Utilisé si l'agent échoue.
export async function analyseDeRepli(
  req: { imageBase64: string; langue: Langue; historique?: EntreeHistorique[] },
  cleApi: string,
  opts: OptionsAgent = {},
  cause = "",
): Promise<ReponseAgent> {
  const debut = Date.now();
  const aujourdhui = opts.aujourdhui ?? aujourdhuiTunis();
  const resultat = await analyserDocument(req.imageBase64, req.langue, cleApi, opts.modeleExtraction);
  return {
    statut: "ok", message: resultat.analyse.resume, resultat,
    actions: actionsParDefaut(resultat.analyse, req.langue, aujourdhui, req.historique ?? []),
    etapes: [`repli : ${cause}`.slice(0, 200)], ms: Date.now() - debut, repli: true,
  };
}
