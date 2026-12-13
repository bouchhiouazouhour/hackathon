// Éléments visuels sans mots : calendrier (jour + mois en chiffres), montant, piège, pastilles de langue.
import { Pressable, Text, View } from "react-native";
import type { Analyse, Langue } from "@shared/types";
import { C, POLICE, ombre } from "@/theme";
import { Icone, type NomIcone } from "./icones";

export function Calendrier({ iso, echelle = 1, label }: { iso: string; echelle?: number; label: string }) {
  const [, m, d] = iso.split("-");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ width: 110 * echelle, borderRadius: 19 * echelle, overflow: "hidden", backgroundColor: C.blanc, alignItems: "center" }}>
      <View style={{ width: "100%", height: 24 * echelle, backgroundColor: C.bleu }} />
      <Text style={{ fontFamily: POLICE.gras, fontSize: 50 * echelle, lineHeight: 56 * echelle, color: C.encre }}>{Number(d)}</Text>
      <Text style={{ fontFamily: POLICE.demi, fontSize: 18 * echelle, color: C.encre, opacity: 0.7, paddingBottom: 6 * echelle }}>{m}</Text>
    </View>
  );
}

// Le montant à mettre en avant : celui « à payer » s'il existe, sinon le premier.
export function montantPrincipal(a: Analyse) {
  return a.montants.find((m) => /payer|total|net/i.test(m.pourquoi)) ?? a.montants[0] ?? null;
}

// 85.4 TND -> "85,400" (le dinar compte 3 décimales).
export function formatMontant(valeur: number, devise: string) {
  return devise === "TND" ? valeur.toFixed(3).replace(".", ",") : String(valeur).replace(".", ",");
}

export function CarteMontant({ m }: { m: Analyse["montants"][number] }) {
  const devise = m.devise === "TND" ? "DT" : m.devise;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${formatMontant(m.valeur, m.devise)} ${devise}`}
      style={[{ backgroundColor: C.blanc, borderRadius: 36, paddingVertical: 22, paddingHorizontal: 20, alignItems: "center", gap: 6 }, ombre()]}>
      <Icone nom="argent" taille={56} couleur={C.olivier} />
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: POLICE.gras, fontSize: 64, lineHeight: 70, color: C.encre }}>
          {formatMontant(m.valeur, m.devise)}
        </Text>
        <Text style={{ fontFamily: POLICE.demi, fontSize: 22, color: C.encre, opacity: 0.7 }}>{devise}</Text>
      </View>
    </View>
  );
}

// Piège = triangle d'alerte + horloge + argent (« frais si retard »), sur fond terracotta.
export function CartePiege({ label }: { label: string }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={[{ flex: 1, borderRadius: 32, backgroundColor: C.terracotta, alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14 }, ombre(C.terracottaOmbre)]}>
      <Icone nom="attention" taille={58} couleur={C.blanc} epaisseur={2.6} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Icone nom="horloge" taille={28} couleur={C.blanc} />
        <Icone nom="plus" taille={22} couleur={C.blanc} epaisseur={3.5} />
        <Icone nom="argent" taille={30} couleur={C.blanc} />
      </View>
    </View>
  );
}

// Icône du type de document, sur une pastille soleil.
export function iconeType(a: Analyse): NomIcone {
  const e = a.emetteur.toUpperCase();
  if (e.includes("SONEDE") || /EAU/.test(e)) return "goutte";
  if (a.type === "facture") return "eclair";
  if (a.type === "ordonnance") return "pilule";
  if (a.type === "banque") return "banque";
  if (a.type === "administratif") return "tampon";
  return "fichier";
}

// Drapeaux : Tunisie = darija, Arabie saoudite = arabe simple (choix d'équipe), France = français.
export const DRAPEAU: Record<Langue, string> = { darija: "🇹🇳", ar: "🇸🇦", fr: "🇫🇷" };
const NOM_LANGUE: Record<Langue, string> = { darija: "تونسي", ar: "عربي", fr: "Français" };

export function PastillesLangue({ langue, onChoisir }: { langue: Langue; onChoisir: (l: Langue) => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 6, paddingBottom: 6 }}>
      {(["darija", "ar", "fr"] as Langue[]).map((l) => {
        const actif = l === langue;
        return (
          <Pressable key={l} accessibilityRole="button" accessibilityLabel={NOM_LANGUE[l]} accessibilityState={{ selected: actif }}
            onPress={() => onChoisir(l)}
            style={[{ width: 92, height: 92, borderRadius: 46, borderWidth: 5, borderColor: actif ? C.olivier : "transparent", backgroundColor: C.blanc, alignItems: "center", justifyContent: "center" }, ombre()]}>
            <Text style={{ fontSize: 48, lineHeight: 60 }}>{DRAPEAU[l]}</Text>
            {actif && (
              <View style={{ position: "absolute", right: -4, bottom: -4, width: 30, height: 30, borderRadius: 15, backgroundColor: C.olivier, alignItems: "center", justifyContent: "center" }}>
                <Icone nom="oui" taille={18} couleur={C.blanc} epaisseur={3.5} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
