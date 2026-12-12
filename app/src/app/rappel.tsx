// Ouvert en touchant une notification : l'app lit le rappel à voix haute.
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import type { Langue } from "@shared/types";
import { Rond } from "@/components/rond";
import { Galet, Icone } from "@/components/icones";
import { parler, taire } from "@/lib/voix";
import { C } from "@/theme";

export default function EcranRappel() {
  const { message = "", langue = "darija" } = useLocalSearchParams<{ message: string; langue: Langue }>();
  const l = langue as Langue;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (message) parler(message, l);
    return () => taire();
  }, [message, l]);

  const decrire = (t: string) => parler(t, l);

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <Galet taille={300} style={{ left: 30, top: 80 }} />
      <View style={styles.centre}>
        <View style={styles.cloche}>
          <Icone nom="cloche" taille={110} />
        </View>
        <Rond label="Réécouter" icone="reecouter" taille={80} onPress={() => parler(message, l)} onDecrire={decrire} style={{ marginTop: 34 }} />
      </View>
      <View style={{ alignItems: "center" }}>
        <Rond label="Accueil" icone="maison" taille={150} fond={C.olivier} couleur={C.blanc} tailleIcone={70} ombre={null}
          onPress={() => router.replace("/")} onDecrire={decrire} style={{ boxShadow: `0px 0px 0px 12px ${C.olivierHalo}` }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, backgroundColor: C.fond, overflow: "hidden" },
  centre: { flex: 1, alignItems: "center", justifyContent: "center" },
  cloche: { width: 200, height: 200, borderRadius: 100, backgroundColor: C.soleil, alignItems: "center", justifyContent: "center" },
});
