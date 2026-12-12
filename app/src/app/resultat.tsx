// Résultat : l'app lit le résumé, puis propose des actions. Rien n'est fait sans un appui de l'utilisateur.
import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, router } from "expo-router";
import { GrosBouton } from "@/components/gros-bouton";
import { memoire } from "@/lib/analyse";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { dateLimite, datesProposees, preparerNotifications, programmerRappels } from "@/lib/rappels";

const DEMO = process.env.EXPO_PUBLIC_DEMO === "1"; // rappel dans 30 s pour la démo

export default function Resultat() {
  const { prefs } = usePrefs();
  const langue = prefs?.langue ?? "darija";
  const r = memoire.dernier;
  const [etapeRappel, setEtapeRappel] = useState<"rien" | "propose" | "fait">("rien");

  const a = r?.analyse;
  // Le résumé, puis les pièges : ce que l'utilisateur entend en arrivant.
  const texteLu = a ? [a.resume, ...a.pieges].join(" ") : "";

  useEffect(() => {
    if (texteLu) parler(texteLu, langue);
    return () => taire();
  }, [texteLu, langue]);

  if (!r || !a) return <Redirect href="/" />;

  const decrire = (t: string) => parler(t, langue);
  const limite = dateLimite(a);
  const numero = a.numeros[0];
  const proche = prefs?.proche ?? null;

  async function rappel() {
    if (!limite) return parler(dire("pas_de_date", langue), langue);
    if (etapeRappel === "rien") {
      setEtapeRappel("propose");
      return parler(dire("rappel_propose", langue), langue);
    }
    // Deuxième appui = confirmation.
    if (!(await preparerNotifications())) return parler("Notifications refusées.", langue);
    const crees = await programmerRappels(a!, datesProposees(a!, limite.date, DEMO), langue);
    setEtapeRappel("fait");
    parler(dire("rappel_cree", langue) + (crees.length > 1 ? ` (${crees.length})` : ""), langue);
  }

  function appeler() {
    if (!numero) return;
    parler(dire("appel", langue), langue, () => Linking.openURL(`tel:${numero.numero}`));
  }

  function partager() {
    if (!proche) return parler(dire("pas_de_proche", langue), langue);
    const message = `${a!.resume}\n\n(Message préparé par l'app, envoyé par moi.)`;
    parler(dire("proche", langue), langue, () =>
      Linking.openURL(`https://wa.me/${proche.telephone}?text=${encodeURIComponent(message)}`),
    );
  }

  const couleurImportance = { faible: "#1a8f3c", moyenne: "#e07a00", haute: "#c62828" }[a.importance];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={[styles.carte, { borderColor: couleurImportance }]}>
        <Text style={styles.resume}>{a.resume}</Text>
        {a.pieges.map((p, i) => (
          <Text key={i} style={styles.piege}>⚠️ {p}</Text>
        ))}
        {a.confiance < 0.6 && <Text style={styles.piege}>❔ Lecture incertaine : vérifier avec un proche.</Text>}
      </View>

      <GrosBouton icone="🔊" label="Réécouter" description="Réécouter" couleur="orange" onPress={() => parler(texteLu, langue)} onDecrire={decrire} />
      <GrosBouton
        icone={etapeRappel === "fait" ? "✅" : "⏰"}
        label={etapeRappel === "propose" ? "Oui, me le rappeler" : etapeRappel === "fait" ? "Rappel créé" : "Rappel"}
        description={dire("rappel_propose", langue)}
        couleur="vert"
        desactive={!limite || etapeRappel === "fait"}
        onPress={rappel}
        onDecrire={decrire}
      />
      {numero && (
        <GrosBouton icone="📞" label={`Appeler ${numero.qui}`} description={dire("appel", langue)} couleur="bleu" onPress={appeler} onDecrire={decrire} />
      )}
      {(a.proposer_proche || proche) && (
        <GrosBouton icone="💬" label={proche ? `Envoyer à ${proche.nom}` : "Prévenir un proche"} description={dire("proche", langue)} couleur="bleu" onPress={partager} onDecrire={decrire} />
      )}
      <GrosBouton icone="📷" label="Autre papier" description={dire("accueil", langue)} couleur="gris" onPress={() => router.replace("/")} onDecrire={decrire} />
      <Text style={styles.mention}>Aide à la compréhension, pas un conseil juridique ou médical.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingTop: 56, gap: 14 },
  carte: { backgroundColor: "white", borderRadius: 20, borderWidth: 4, padding: 16, gap: 10 },
  resume: { fontSize: 22, lineHeight: 34, writingDirection: "auto" },
  piege: { fontSize: 17, color: "#8a1c1c" },
  mention: { fontSize: 12, color: "#777", textAlign: "center", marginTop: 8 },
});
