// Vérifie l'identifiant document utilisé par l'historique local (app/src/lib/document-id.ts).
import assert from "node:assert/strict";
import { idDocument } from "../app/src/lib/document-id.ts";

const facture = {
  type: "facture",
  montants: [{ valeur: 72.15, pourquoi: "montant HT" }, { valeur: 85.4, pourquoi: "net à payer" }],
  dates: [{ date: "2026-10-01" }, { date: "2027-01-15" }, { date: "2026-11-30" }],
};
assert.equal(idDocument(facture), "facture|85.400|2027-01-15");
console.log("ok 1 : montant à payer et date limite retenus");

// Deuxième lecture du même papier : émetteur écrit autrement, dates dans un autre ordre -> même identifiant.
assert.equal(idDocument({ ...facture, dates: [...facture.dates].reverse() }), idDocument(facture));
console.log("ok 2 : même document reconnu malgré un ordre différent");

// Autre mois : autre identifiant.
assert.notEqual(idDocument({ ...facture, dates: [{ date: "2027-02-15" }] }), idDocument(facture));
console.log("ok 3 : facture du mois suivant distincte");

// Sans montant ou sans date : pas d'identifiant, donc pas de fusion risquée.
assert.equal(idDocument({ ...facture, montants: [] }), null);
assert.equal(idDocument({ ...facture, dates: [{ date: "" }] }), null);
console.log("ok 4 : pas de fusion sans montant ou sans date");
