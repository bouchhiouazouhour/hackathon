// Conditions d'utilisation (confidentialité). Premier lancement : lues à voix haute, accord obligatoire (bouton vert).
// Ouvert depuis le bouton « خصوصية » (?relire=1) : simple relecture, avec un bouton retour.
import { useCallback } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Rond } from "@/components/rond";
import { Icone } from "@/components/icones";
import { CONDITIONS, VERSION_CONDITIONS, texteConditions } from "@/lib/conditions";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { C, POLICE } from "@/theme";

export default function Conditions() {
  const { prefs, maj } = usePrefs();
  const insets = useSafeAreaInsets();
  const { relire, suite } = useLocalSearchParams<{ relire?: string; suite?: string }>();
  const langue = prefs?.langue ?? "darija";
  const accord = !relire;
  const c = CONDITIONS[langue];
  const rtl = langue !== "fr";

  const lire = useCallback(() => parler(texteConditions(langue, accord), langue), [langue, accord]);

  useFocusEffect(
    useCallback(() => {
      lire();
      return () => taire();
    }, [lire]),
  );

  async function accepter() {
    taire();
    await maj({ conditions_version: VERSION_CONDITIONS });
    router.replace(suite === "aidant" ? "/aidant" : "/");
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.entete}>
        {relire && <Rond label="Retour" icone="retour" onPress={() => router.back()} onDecrire={lire} ombre={null} />}
        <Rond label="خصوصية" icone="haut-parleur" onPress={lire} onDecrire={lire} ombre={null} style={{ marginLeft: "auto" }} />
      </View>

      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
        <Text style={[styles.titre, rtl && styles.rtl]}>{c.titre}</Text>
        {c.points.map((p, i) => (
          <Text key={i} style={[styles.point, rtl && styles.rtl]}>{`${i + 1}. ${p}`}</Text>
        ))}
      </ScrollView>

      {accord && (
        <View style={styles.bas}>
          <Rond label={c.accord} taille={150} fond={C.olivier} onPress={accepter} onDecrire={lire} ombre={null}
            style={{ boxShadow: `0px 0px 0px 12px ${C.olivierHalo}` }}>
            <Icone nom="oui" taille={80} couleur={C.blanc} epaisseur={4} />
          </Rond>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, gap: 12, backgroundColor: C.fond },
  entete: { flexDirection: "row", alignItems: "center" },
  titre: { fontFamily: POLICE.gras, fontSize: 24, color: C.encre },
  point: { fontFamily: POLICE.normal, fontSize: 18, lineHeight: 28, color: C.encre },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  bas: { alignItems: "center", paddingTop: 8 },
});
