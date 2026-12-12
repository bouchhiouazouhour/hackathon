// Accueil : un seul gros bouton vert pour photographier un papier, un bouton aide pour réécouter.
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { GrosBouton } from "@/components/gros-bouton";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { analyser, memoire, prendrePhoto } from "@/lib/analyse";
import { MODE_MOCK } from "@/lib/config";

export default function Accueil() {
  const { prefs } = usePrefs();
  const [chargement, setChargement] = useState(false);
  const langue = prefs?.langue ?? "darija";

  useFocusEffect(
    useCallback(() => {
      if (prefs?.onboarding_fait) parler(dire("accueil", langue), langue);
      return () => taire();
    }, [prefs?.onboarding_fait, langue]),
  );

  if (!prefs) return null;
  if (!prefs.onboarding_fait) return <Redirect href="/onboarding" />;

  const decrire = (t: string) => parler(t, langue);

  async function lirePapier(source: "camera" | "galerie") {
    taire();
    const photo = await prendrePhoto(source);
    if (!photo) return parler(dire("photo_annulee", langue), langue);
    setChargement(true);
    parler(dire("analyse_en_cours", langue), langue);
    try {
      memoire.dernier = await analyser(photo, langue);
      router.push("/resultat");
    } catch (e) {
      console.warn(e);
      parler(dire("erreur_reseau", langue), langue);
    } finally {
      setChargement(false);
    }
  }

  return (
    <View style={styles.page}>
      {MODE_MOCK && <Text style={styles.mock}>MODE MOCK (pas de serveur configuré)</Text>}
      <View style={styles.haut}>
        <GrosBouton icone="❓" label="Aide" description={dire("aide", langue)} couleur="gris" onPress={() => parler(dire("aide", langue), langue)} onDecrire={decrire} />
        <GrosBouton icone="⚙️" label="Aidant" description="Réglages pour la personne qui aide." couleur="bleu" onPress={() => router.push("/aidant")} onDecrire={decrire} />
      </View>
      <View style={styles.centre}>
        {chargement ? (
          <ActivityIndicator size={96} color="#1a8f3c" />
        ) : (
          <>
            <GrosBouton grand icone="📷" label="Lire un papier" description={dire("accueil", langue)} couleur="vert" onPress={() => lirePapier("camera")} onDecrire={decrire} />
            <GrosBouton icone="🖼️" label="Choisir une photo" description="Choisir une photo déjà prise." couleur="gris" onPress={() => lirePapier("galerie")} onDecrire={decrire} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, paddingTop: 56, gap: 16 },
  haut: { flexDirection: "row", gap: 12, justifyContent: "space-between" },
  centre: { flex: 1, justifyContent: "flex-end", gap: 16, paddingBottom: 24 },
  mock: { textAlign: "center", color: "#c62828", fontWeight: "700" },
});
