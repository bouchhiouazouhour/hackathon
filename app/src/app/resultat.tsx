// Résultat Galet : aucun mot, seulement des chiffres et des icônes. L'app lit le résumé en arrivant.
// Chaque action ouvre l'écran de confirmation : rien n'est fait sans un « oui ».
import { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router } from "expo-router";
import type { Analyse } from "@shared/types";
import { Rond } from "@/components/rond";
import { Icone } from "@/components/icones";
import { Calendrier, CarteMontant, CartePiege, iconeType } from "@/components/cartes";
import { memoire } from "@/lib/analyse";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire, useParlant } from "@/lib/voix";
import { dateLimite } from "@/lib/rappels";
import { C, POLICE, ombre } from "@/theme";

// Le montant à mettre en avant : celui « à payer » s'il existe, sinon le premier.
function montantPrincipal(a: Analyse) {
  return a.montants.find((m) => /payer|total|net/i.test(m.pourquoi)) ?? a.montants[0] ?? null;
}

export default function Resultat() {
  const { prefs } = usePrefs();
  const insets = useSafeAreaInsets();
  const parlant = useParlant();
  const langue = prefs?.langue ?? "darija";
  const a = memoire.dernier?.analyse;
  const texteLu = a ? [a.resume, ...a.pieges].join(" ") : "";

  useEffect(() => {
    if (texteLu) parler(texteLu, langue);
    return () => taire();
  }, [texteLu, langue]);

  if (!a) return <Redirect href="/" />;

  const decrire = (t: string) => parler(t, langue);
  const montant = montantPrincipal(a);
  const limite = dateLimite(a);
  const numero = a.numeros[0];
  // Halo jaune sur les actions que l'agent propose (l'utilisateur décide toujours).
  const propose = (t: "rappel" | "appel" | "partage") =>
    memoire.actions.some((x) => x.type === t && !(x.type === "rappel" && x.deja_programme))
      ? { boxShadow: `0px 0px 0px 6px ${C.soleil}` } : undefined;
  const confirmer = (action: "rappel" | "appel" | "proche") => {
    taire();
    router.push({ pathname: "/confirmer", params: { action } });
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.entete}>
        <Rond label="Retour" icone="retour" onPress={() => router.replace("/")} onDecrire={decrire} ombre={null} />
        <View accessible accessibilityRole="image" accessibilityLabel={a.emetteur || a.type} style={styles.pastilleType}>
          <Icone nom={iconeType(a)} taille={34} />
        </View>
        <Rond label={parlant ? "Pause" : "Écouter"} onPress={() => (parlant ? taire() : parler(texteLu, langue))} onDecrire={decrire}
          fond={C.olivier} ombre={null} style={{ marginLeft: "auto", width: 128, borderRadius: 32 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icone nom={parlant ? "pause" : "play"} taille={26} couleur={C.blanc} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              {[14, 26, 18, 30, 12].map((h, i) => (
                <View key={i} style={{ width: 5, height: parlant ? h : 8, backgroundColor: C.blanc, borderRadius: 3 }} />
              ))}
            </View>
          </View>
        </Rond>
      </View>

      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        {montant && <CarteMontant m={montant} />}

        {(limite || a.pieges.length > 0) && (
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            {limite && (
              <View style={[styles.carte, ombre()]}>
                <Calendrier iso={limite.date} label={limite.quoi} />
              </View>
            )}
            {a.pieges.length > 0 && <CartePiege label={a.pieges.join(". ")} />}
          </View>
        )}

        {a.confiance < 0.6 && (
          <View accessible accessibilityRole="image" accessibilityLabel="Lecture incertaine, montre ce papier à un proche"
            style={[styles.doute, ombre()]}>
            <Icone nom="attention" taille={36} couleur={C.terracotta} />
            <Icone nom="proche" taille={36} couleur={C.bleu} />
          </View>
        )}

        {prefs?.afficher_texte && (
          <View style={[styles.texte, ombre()]}>
            <Text style={styles.resume}>{a.resume}</Text>
            {a.pieges.map((p, i) => <Text key={i} style={styles.piege}>⚠ {p}</Text>)}
          </View>
        )}
      </ScrollView>

      <View style={styles.actions}>
        <Rond label="Réécouter" icone="reecouter" taille={72} onPress={() => parler(texteLu, langue)} onDecrire={decrire} />
        <Rond label="Me rappeler" icone="cloche" taille={72} fond={C.bleu} couleur={C.blanc} desactive={!limite} onPress={() => confirmer("rappel")} onDecrire={decrire} style={propose("rappel")} />
        <Rond label="Appeler" icone="telephone" taille={72} fond={C.olivier} couleur={C.blanc} desactive={!numero} onPress={() => confirmer("appel")} onDecrire={decrire} style={propose("appel")} />
        <Rond label="Envoyer à un proche" icone="proche" taille={72} fond={C.soleil} onPress={() => confirmer("proche")} onDecrire={decrire} style={propose("partage") && { boxShadow: `0px 0px 0px 6px ${C.bleu}` }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, gap: 16, backgroundColor: C.fond },
  entete: { flexDirection: "row", alignItems: "center", gap: 12 },
  pastilleType: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.soleil, alignItems: "center", justifyContent: "center" },
  carte: { backgroundColor: C.blanc, borderRadius: 32, padding: 14, alignItems: "center", justifyContent: "center" },
  doute: { backgroundColor: C.blanc, borderRadius: 32, padding: 14, flexDirection: "row", justifyContent: "center", gap: 18 },
  texte: { backgroundColor: C.blanc, borderRadius: 28, padding: 18, gap: 8 },
  resume: { fontFamily: POLICE.normal, fontSize: 20, lineHeight: 32, color: C.encre, writingDirection: "auto" },
  piege: { fontFamily: POLICE.demi, fontSize: 16, color: C.terracotta },
  actions: { flexDirection: "row", justifyContent: "space-between" },
});
