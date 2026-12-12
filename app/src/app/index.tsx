// Accueil Galet : un seul geste évident, le gros rond vert « papier qui parle » ouvre l'appareil photo.
// En haut : haut-parleur (aide vocale), image (photo déjà prise), réglages (aidant). En bas : langue.
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router, useFocusEffect } from "expo-router";
import type { Langue } from "@shared/types";
import { Rond } from "@/components/rond";
import { Galet, PapierQuiParle } from "@/components/icones";
import { PastillesLangue } from "@/components/cartes";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { analyser, memoire, prendrePhoto } from "@/lib/analyse";
import { MODE_MOCK } from "@/lib/config";
import { C, POLICE } from "@/theme";

export default function Accueil() {
  const { prefs, maj } = usePrefs();
  const insets = useSafeAreaInsets();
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
  const choisirLangue = (l: Langue) => maj({ langue: l });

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
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <Galet taille={260} style={{ left: -90, top: -70 }} />
      <Galet taille={220} couleur={C.galetClair} style={{ right: -80, bottom: 160 }} />

      <View style={styles.haut}>
        <Rond label={dire("aide", langue)} icone="haut-parleur" onPress={() => parler(dire("aide", langue), langue)} onDecrire={decrire} ombre={null} />
        <Rond label="Photo déjà prise" icone="image" onPress={() => lirePapier("galerie")} onDecrire={decrire} ombre={null} />
        <Rond label="Réglages" icone="reglages" onPress={() => router.push("/aidant")} onDecrire={decrire} ombre={null} />
      </View>

      <View style={styles.centre}>
        {chargement ? (
          <View style={styles.attente}>
            <ActivityIndicator size={120} color={C.olivier} />
          </View>
        ) : (
          <Rond label={dire("accueil", langue)} taille={286} fond={C.olivier} onPress={() => lirePapier("camera")} onDecrire={decrire} ombre={null}
            style={{ boxShadow: `0px 0px 0px 16px ${C.olivierHalo}, 0px 14px 0px 16px ${C.olivierHaloOmbre}` }}>
            <PapierQuiParle largeur={190} />
          </Rond>
        )}
      </View>

      <PastillesLangue langue={langue} onChoisir={choisirLangue} />
      {MODE_MOCK && <Text style={styles.mock}>MOCK</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, backgroundColor: C.fond, overflow: "hidden" },
  haut: { flexDirection: "row", justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  attente: { width: 286, height: 286, borderRadius: 143, backgroundColor: C.olivierHalo, alignItems: "center", justifyContent: "center" },
  mock: { position: "absolute", top: 50, alignSelf: "center", color: C.terracotta, fontFamily: POLICE.gras },
});
