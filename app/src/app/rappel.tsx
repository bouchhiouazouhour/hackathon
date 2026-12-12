// Ouvert en touchant une notification : l'app lit le rappel à voix haute.
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import type { Langue } from "@shared/types";
import { GrosBouton } from "@/components/gros-bouton";
import { parler, taire } from "@/lib/voix";

export default function EcranRappel() {
  const { message = "", langue = "darija" } = useLocalSearchParams<{ message: string; langue: Langue }>();
  const l = langue as Langue;

  useEffect(() => {
    if (message) parler(message, l);
    return () => taire();
  }, [message, l]);

  return (
    <View style={styles.page}>
      <Text style={styles.icone}>⏰</Text>
      <Text style={styles.texte}>{message}</Text>
      <View style={styles.bas}>
        <GrosBouton icone="🔊" label="Réécouter" description="Réécouter" couleur="orange" onPress={() => parler(message, l)} onDecrire={(t) => parler(t, l)} />
        <GrosBouton grand icone="🏠" label="Accueil" description="Accueil" couleur="vert" onPress={() => router.replace("/")} onDecrire={(t) => parler(t, l)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, paddingTop: 72, alignItems: "stretch" },
  icone: { fontSize: 96, textAlign: "center" },
  texte: { fontSize: 24, textAlign: "center", marginTop: 16 },
  bas: { flex: 1, justifyContent: "flex-end", gap: 16, paddingBottom: 24 },
});
