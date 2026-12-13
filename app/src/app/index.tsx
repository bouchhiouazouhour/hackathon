// Accueil Galet : un seul geste évident, le gros rond vert « papier qui parle » ouvre l'appareil photo.
// En haut : haut-parleur (aide vocale), image (photo déjà prise), réglages (aidant). En bas : langue.
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router, useFocusEffect } from "expo-router";
import type { Langue } from "@shared/types";
import { Rond } from "@/components/rond";
import { VERSION_CONDITIONS } from "@/lib/conditions";
import { Galet, Icone, PapierQuiParle } from "@/components/icones";
import { PastillesLangue } from "@/components/cartes";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { afficherDocument, lancerAgent, prendrePhoto } from "@/lib/analyse";
import { enregistrerDocument } from "@/lib/historique";
import { MODE_MOCK } from "@/lib/config";
import { C, POLICE } from "@/theme";

export default function Accueil() {
  const { prefs, maj } = usePrefs();
  const insets = useSafeAreaInsets();
  const [chargement, setChargement] = useState(false);
  // Photo à reprendre (floue, sombre, coupée...) : message de l'agent, rejouable, et badge sur le gros rond.
  const [reprise, setReprise] = useState<string | null>(null);
  const langue = prefs?.langue ?? "darija";

  useFocusEffect(
    useCallback(() => {
      if (prefs?.onboarding_fait) parler(dire("accueil", langue), langue);
      return () => taire();
    }, [prefs?.onboarding_fait, langue]),
  );

  if (!prefs) return null;
  if (!prefs.onboarding_fait) return <Redirect href="/onboarding" />;
  if (prefs.conditions_version < VERSION_CONDITIONS) return <Redirect href="/conditions" />;

  const decrire = (t: string) => parler(t, langue);
  const choisirLangue = (l: Langue) => maj({ langue: l });

  async function lirePapier(source: "camera" | "galerie") {
    taire();
    setReprise(null);
    const photo = await prendrePhoto(source);
    if (!photo) return parler(dire("photo_annulee", langue), langue);
    setChargement(true);
    parler(dire("analyse_en_cours", langue), langue);
    try {
      const r = await lancerAgent(photo, langue);
      if (__DEV__) console.log(`[agent] ${r.ms} ms, repli=${r.repli}`, r.etapes);
      if (r.statut === "reprendre" || !r.resultat) {
        setReprise(r.message);
        parler(r.message, langue);
        return;
      }
      // Historique local : même document déjà photographié -> pas de doublon, rappels existants réutilisés.
      const { doc, deja } = await enregistrerDocument(r.resultat, langue);
      await afficherDocument(r.resultat, r.actions, doc.id, deja ? dire("deja_vu", langue) : undefined);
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
        <Rond label={dire("aide", langue)} icone="haut-parleur" onPress={() => parler(reprise ?? dire("aide", langue), langue)} onDecrire={decrire} ombre={null} />
        <Rond label={dire("historique", langue)} icone="horloge" onPress={() => router.push("/historique")} onDecrire={decrire} ombre={null} />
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
            {reprise && (
              <View style={styles.badgeReprise} accessible accessibilityLabel={reprise}>
                <Icone nom="reecouter" taille={46} couleur={C.encre} epaisseur={2.6} />
              </View>
            )}
          </Rond>
        )}
      </View>

      <PastillesLangue langue={langue} onChoisir={choisirLangue} />
      {(MODE_MOCK || prefs.mode_demo) && <Text style={styles.mock}>{[MODE_MOCK && "MOCK", prefs.mode_demo && "DÉMO 10 s"].filter(Boolean).join(" · ")}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, backgroundColor: C.fond, overflow: "hidden" },
  haut: { flexDirection: "row", justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  attente: { width: 286, height: 286, borderRadius: 143, backgroundColor: C.olivierHalo, alignItems: "center", justifyContent: "center" },
  badgeReprise: { position: "absolute", right: -6, top: -6, width: 92, height: 92, borderRadius: 46, backgroundColor: C.soleil, alignItems: "center", justifyContent: "center", borderWidth: 6, borderColor: C.fond },
  mock: { position: "absolute", top: 50, alignSelf: "center", color: C.terracotta, fontFamily: POLICE.gras },
});
