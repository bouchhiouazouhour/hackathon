// Copie shared/types.ts (la référence) vers supabase/functions/_shared/types.ts,
// car une Edge Function déployée ne peut pas importer un fichier hors de supabase/functions/.
// Lancer après chaque modification du contrat : npm run sync:types
import { readFileSync, writeFileSync } from "node:fs";

const src = new URL("../shared/types.ts", import.meta.url);
const dst = new URL("../supabase/functions/_shared/types.ts", import.meta.url);
const entete = "// FICHIER GÉNÉRÉ par scripts/sync-types.mjs. Ne pas modifier ici : modifier shared/types.ts.\n";
writeFileSync(dst, entete + readFileSync(src, "utf8"));
console.log("types synchronisés ->", dst.pathname);
