// Teste les vérifications en code (sans appel à Claude). Lancer : npm run test:verif
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifier } from "../supabase/functions/_shared/pipeline.ts";

const mock = JSON.parse(readFileSync(new URL("../shared/mock.json", import.meta.url), "utf8")).analyse;

// 1. Le mock est valide et son résumé ne cite que des chiffres extraits.
let r = verifier(mock, "darija");
assert.equal(r.verification.resume_remplace, false, "le mock ne doit pas être remplacé");
console.log("ok 1 : mock valide");

// 2. Un montant inventé dans le résumé déclenche le remplacement.
r = verifier({ ...mock, resume: "لازمك تخلص 120 دينار قبل 15 جانفي." }, "darija");
assert.equal(r.verification.resume_remplace, true);
assert.deepEqual(r.verification.chiffres_inconnus, ["120"]);
assert.ok(!r.analyse.resume.includes("120"));
console.log("ok 2 : montant inventé remplacé ->", r.analyse.resume);

// 3. Chiffres arabes-indiens reconnus.
r = verifier({ ...mock, resume: "المبلغ ٨٥ دينار و٤٠٠ مليم." }, "darija");
assert.equal(r.verification.resume_remplace, false);
console.log("ok 3 : chiffres arabes reconnus");

// 4. Date impossible et numéro invalide retirés, confiance plafonnée.
r = verifier(
  {
    ...mock,
    dates: [{ date: "2027-02-31", quoi: "limite", texte_original: "31/02/2027" }],
    numeros: [{ numero: "123456789012", qui: "?" }, { numero: "+216 71 000 000", qui: "agence" }],
  },
  "fr",
);
assert.equal(r.analyse.dates.length, 0);
assert.deepEqual(r.analyse.numeros, [{ numero: "71000000", qui: "agence" }]);
assert.ok(r.analyse.confiance <= 0.6);
console.log("ok 4 : date et numéro invalides retirés", r.verification.avertissements);

// 5. JSON non conforme rejeté.
assert.throws(() => verifier({ ...mock, importance: "énorme" }, "fr"));
console.log("ok 5 : JSON invalide rejeté");

console.log("\nToutes les vérifications passent.");
