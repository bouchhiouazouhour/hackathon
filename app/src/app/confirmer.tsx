// Confirmation Galet : l'app dit ce qu'elle propose, l'utilisateur répond avec le gros ✓ vert ou le ✗.
// Même logique qu'avant (rappel local, tel:, wa.me), seulement déplacée ici.
import { useEffect, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Rond } from "@/components/rond";
import { Galet, Icone } from "@/components/icones";
import { Calendrier } from "@/components/cartes";
import { memoire } from "@/lib/analyse";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { dateLimite, datesDepuisJours, datesProposees, preparerNotifications, programmerRappels } from "@/lib/rappels";
import { C, POLICE } from "@/theme";


type Action = "rappel" | "appel" | "proche";

export default function Confirmer() {
  const { action } = useLocalSearchParams<{ action: Action }>();
  const { prefs } = usePrefs();
  const insets = useSafeAreaInsets();
  const [fait, setFait] = useState(false);
  const langue = prefs?.langue ?? "darija";
  const a = memoire.dernier?.analyse;
  // Propositions de l'agent (dates de rappel choisies selon l'enjeu, numéro utile, partage conseillé).
  const pRappel = memoire.actions.find((x) => x.type === "rappel");
  const pAppel = memoire.actions.find((x) => x.type === "appel");
  const pPartage = memoire.actions.find((x) => x.type === "partage");
  const limite = a ? (pRappel && a.dates.find((d) => d.date === pRappel.date_limite)) || dateLimite(a) : null;
  const demo = !!prefs?.mode_demo; // réglage aidant : rappel 10 s après le ✓
  const deja = !!pRappel?.deja_programme && !demo;
  const numero = (pAppel && a?.numeros.find((n) => n.numero === pAppel.numero)) || a?.numeros[0];
  const proche = prefs?.proche ?? null;
  const raison = action === "rappel" ? pRappel?.raison : action === "appel" ? pAppel?.raison : pPartage?.raison;

  const question = [
    action === "rappel" ? dire(!limite ? "pas_de_date" : deja ? "rappel_deja" : "rappel_propose", langue)
    : action === "appel" ? dire("appel", langue)
    : dire(proche ? "proche" : "pas_de_proche", langue),
    deja ? "" : raison ?? "",
  ].filter(Boolean).join(" ");

  useEffect(() => {
    parler(question, langue);
    return () => taire();
  }, [question, langue]);

  if (!a) return <Redirect href="/" />;
  const possible = action === "rappel" ? !!limite && !deja : action === "appel" ? !!numero : !!proche;

  async function oui() {
    if (action === "rappel" && limite) {
      if (!(await preparerNotifications())) return parler("Notifications refusées.", langue);
      const dates = demo ? datesDepuisJours([], true)
        : pRappel?.dates.length ? datesDepuisJours(pRappel.dates) : datesProposees(a!, limite.date);
      await programmerRappels(a!, dates, langue, limite.date, memoire.docId);
      setFait(true);
      parler(dire("rappel_cree", langue), langue, () => router.back());
    } else if (action === "appel" && numero) {
      taire();
      await Linking.openURL(`tel:${numero.numero}`);
      router.back();
    } else if (action === "proche" && proche) {
      taire();
      const message = `${a!.resume}\n\n(Message préparé par l'app, envoyé par moi.)`;
      await Linking.openURL(`https://wa.me/${proche.telephone}?text=${encodeURIComponent(message)}`);
      router.back();
    } else if (action === "proche") {
      // Pas de proche enregistré : on ouvre les réglages pour l'aidant.
      router.replace("/aidant");
    }
  }

  const decrire = (t: string) => parler(t, langue);

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <Galet taille={300} style={{ left: 30, top: 80 }} />

      <View style={styles.centre}>
        <View>
          {action === "rappel" && limite ? (
            <Calendrier iso={limite.date} echelle={1.73} label={limite.quoi} />
          ) : action === "appel" && numero ? (
            <View style={styles.illustration}>
              <Icone nom="telephone" taille={96} couleur={C.olivier} />
              <Text style={styles.numero}>{numero.numero.replace(/(\d{2})(?=\d)/g, "$1 ")}</Text>
            </View>
          ) : (
            <View style={styles.illustration}>
              <Icone nom="proche" taille={110} couleur={possible ? C.bleu : C.terracotta} />
            </View>
          )}
          <View style={styles.badge}>
            <Icone nom={fait || deja ? "oui" : action === "rappel" ? "cloche" : action === "appel" ? "telephone" : "proche"} taille={44} epaisseur={fait ? 3.5 : 2.4} />
          </View>
        </View>
        <Rond label="Réécouter la question" icone="haut-parleur" onPress={() => parler(question, langue)} onDecrire={decrire} ombre={null} style={{ marginTop: 34 }} />
      </View>

      <View style={styles.bas}>
        <Rond label="Non" icone="non" taille={130} bordure={C.encre} epaisseur={3} tailleIcone={60} ombre={null} onPress={() => router.back()} onDecrire={decrire} />
        <Rond label="Oui" icone="oui" taille={170} fond={C.olivier} couleur={C.blanc} epaisseur={3} tailleIcone={84} ombre={null}
          desactive={fait || (!possible && action !== "proche")} onPress={oui} onDecrire={decrire}
          style={{ boxShadow: `0px 0px 0px 12px ${C.olivierHalo}` }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, backgroundColor: C.fond, overflow: "hidden" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  illustration: { width: 190, minHeight: 190, borderRadius: 34, backgroundColor: C.blanc, alignItems: "center", justifyContent: "center", gap: 8, padding: 12, boxShadow: "0px 10px 0px rgba(43,33,24,0.15)" },
  numero: { fontFamily: POLICE.gras, fontSize: 26, color: C.encre },
  badge: { position: "absolute", right: -34, top: -30, width: 88, height: 88, borderRadius: 44, backgroundColor: C.soleil, alignItems: "center", justifyContent: "center", borderWidth: 6, borderColor: C.fond },
  bas: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4, paddingBottom: 10 },
});
