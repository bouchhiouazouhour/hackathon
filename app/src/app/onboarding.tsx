// Premier lancement : l'app parle tout de suite. Choix de la langue (pastilles), puis gros rond vert = commencer.
// Le rond bleu (deux personnes) = quelqu'un m'aide : ouvre les réglages pour l'aidant.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import type { Langue } from "@shared/types";
import { Rond } from "@/components/rond";
import { Galet, Icone } from "@/components/icones";
import { PastillesLangue } from "@/components/cartes";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { C } from "@/theme";

export default function Onboarding() {
  const { maj } = usePrefs();
  const insets = useSafeAreaInsets();
  const [langue, setLangue] = useState<Langue>("darija");

  useEffect(() => {
    parler(dire("bienvenue", langue), langue);
    return () => taire();
  }, [langue]);

  const decrire = () => parler(dire("bienvenue", langue), langue);

  async function terminer(aidant: boolean) {
    taire();
    await maj({ onboarding_fait: true, langue });
    router.replace({ pathname: "/conditions", params: { suite: aidant ? "aidant" : "accueil" } }); // accord obligatoire avant la suite
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <Galet taille={260} style={{ left: -90, top: -70 }} />
      <Galet taille={220} couleur={C.galetClair} style={{ right: -80, bottom: 160 }} />

      <View style={styles.haut}>
        <Rond label="Réécouter" icone="haut-parleur" onPress={decrire} onDecrire={decrire} ombre={null} />
        <Rond label="Quelqu'un m'aide" icone="proche" fond={C.bleu} couleur={C.blanc} onPress={() => terminer(true)} onDecrire={decrire} ombre={null} />
      </View>

      <View style={styles.centre}>
        <Rond label="Commencer" taille={240} fond={C.olivier} onPress={() => terminer(false)} onDecrire={decrire} ombre={null}
          style={{ boxShadow: `0px 0px 0px 16px ${C.olivierHalo}, 0px 14px 0px 16px ${C.olivierHaloOmbre}` }}>
          <Icone nom="play" taille={120} couleur={C.blanc} />
        </Rond>
      </View>

      <PastillesLangue langue={langue} onChoisir={setLangue} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, backgroundColor: C.fond, overflow: "hidden" },
  haut: { flexDirection: "row", justifyContent: "space-between" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
});
