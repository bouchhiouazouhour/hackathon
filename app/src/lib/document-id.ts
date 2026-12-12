// Identifiant d'un document, pour le reconnaître quand on le photographie une deuxième fois.
// Pas de numéro de facture extrait pour l'instant : on utilise type + montant principal + première date limite.
// L'émetteur n'en fait pas partie, car le modèle ne l'écrit pas toujours pareil ("STEG" ou le nom complet).
// Fonction pure, sans import : testée sous Node (scripts/test-historique.ts).
type Champs = {
  type: string;
  montants: { valeur: number; pourquoi: string }[];
  dates: { date: string }[];
};

export function idDocument(a: Champs): string | null {
  const m = a.montants.find((x) => /payer|total|net/i.test(x.pourquoi)) ?? a.montants[0];
  const d = a.dates.map((x) => x.date).filter(Boolean).sort().at(-1); // date la plus tardive = en général la date limite
  if (!m || !d) return null; // trop peu d'éléments fiables : on ne fusionne pas
  return `${a.type}|${m.valeur.toFixed(3)}|${d}`;
}
