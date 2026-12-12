// FICHIER GÉNÉRÉ par scripts/sync-types.mjs. Ne pas modifier ici : modifier shared/types.ts.
// Contrat de données partagé entre l'app (app/) et le backend (supabase/functions/).
// Ce fichier ne contient que des types : aucun import, pour être lisible par Node, Deno et Expo.
// Toute modification se décide à deux.

export type Langue = "darija" | "ar" | "fr";

export type TypeDocument = "facture" | "ordonnance" | "administratif" | "banque" | "autre";

export type Analyse = {
  type: TypeDocument;
  emetteur: string; // STEG, SONEDE, médecin... vide si inconnu
  resume: string; // 3 phrases maximum, à lire à voix haute
  importance: "faible" | "moyenne" | "haute";
  dates: { date: string; quoi: string; texte_original: string }[]; // date au format AAAA-MM-JJ
  numeros: { numero: string; qui: string }[];
  montants: { valeur: number; devise: string; pourquoi: string; texte_original: string }[];
  // Autres chiffres lus (consommation, référence...) : sert au garde-fou, pas à l'affichage.
  autres_chiffres: { quoi: string; texte_original: string }[];
  pieges: string[];
  proposer_proche: boolean;
  confiance: number; // entre 0 et 1
};

// Ce que la fonction `analyse` ajoute après ses vérifications en code.
export type Verification = {
  // true si le résumé du modèle a été remplacé parce qu'il citait un chiffre absent de l'extraction
  resume_remplace: boolean;
  chiffres_inconnus: string[];
  avertissements: string[]; // ex : "date invalide retirée : 2026-02-31"
};

export type ReponseAnalyse = {
  analyse: Analyse;
  verification: Verification;
  modele: string;
  ms: number;
};

export type RequeteAnalyse = {
  imageBase64: string; // JPEG redimensionné à 1568 px max côté app
  langue: Langue;
};

export type ErreurApi = { erreur: string };

// Rappel stocké sur le téléphone (AsyncStorage) et programmé en notification locale.
export type Rappel = {
  id: string; // identifiant de la notification locale
  titre: string;
  message: string; // texte lu à voix haute quand on ouvre la notification
  date_rappel: string; // ISO complet, heure de Tunis
  date_limite: string; // AAAA-MM-JJ
  statut: "prevu" | "fait" | "annule";
  emetteur?: string; // pour reconnaître un document déjà traité (historique local envoyé à l'agent)
  document_id?: string; // identifiant du document dans l'historique local (voir app/src/lib/document-id.ts)
};

// Mémoire de conversation sur le document actif (5 derniers échanges max, jamais stockée).
export type MessageConversation = { role: "utilisateur" | "assistant"; texte: string };

// Proche de confiance enregistré en mode aidant.
export type Proche = { nom: string; telephone: string }; // téléphone au format international, ex : 21612345678

// ---------- Agent d'entrée (fonction "agent") ----------

// Mesures de qualité calculées sur le téléphone, sans IA, sur une vignette de 512 px.
export type Qualite = {
  nettete: number; // variance du laplacien (plus c'est haut, plus c'est net)
  luminosite: number; // moyenne de 0 (noir) à 255 (blanc)
};

// Résumé de l'historique local (rappels déjà programmés). Jamais stocké côté serveur.
export type EntreeHistorique = { emetteur: string; date_limite: string };

export type RequeteAgent = RequeteAnalyse & {
  qualite?: Qualite;
  historique?: EntreeHistorique[];
};

export type MotifReprise = "floue" | "sombre" | "coupee" | "pas_document" | "page_manquante";

// Actions proposées par l'agent. Aucune n'est exécutée sans le ✓ de l'utilisateur.
export type ActionProposee =
  | {
      type: "rappel";
      strategie: "renforcee" | "simple";
      date_limite: string; // AAAA-MM-JJ
      dates: string[]; // jours de rappel AAAA-MM-JJ (9 h côté app). Vide si deja_programme
      deja_programme: boolean;
      raison: string; // une phrase courte dans la langue choisie, sans chiffre
    }
  | { type: "appel"; numero: string; qui: string; raison: string }
  | { type: "partage"; raison: string };

export type ReponseAgent = {
  statut: "ok" | "reprendre";
  motif?: MotifReprise; // si statut = "reprendre"
  message: string; // texte à lire à voix haute (résumé vérifié, ou demande de reprise)
  resultat?: ReponseAnalyse; // si statut = "ok"
  actions: ActionProposee[];
  etapes: string[]; // trace courte des outils appelés, pour le débogage et la démo
  ms: number;
  repli: boolean; // true si l'agent a échoué et que l'analyse simple a pris le relais
};
