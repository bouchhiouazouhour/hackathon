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
};

// Mémoire de conversation sur le document actif (5 derniers échanges max, jamais stockée).
export type MessageConversation = { role: "utilisateur" | "assistant"; texte: string };

// Proche de confiance enregistré en mode aidant.
export type Proche = { nom: string; telephone: string }; // téléphone au format international, ex : 21612345678
