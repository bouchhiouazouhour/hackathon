// Gros bouton accessible : appui court = action, appui long = le bouton dit à voix haute ce qu'il fait.
import { Pressable, StyleSheet, Text, View } from "react-native";

const COULEURS = {
  vert: "#1a8f3c",
  bleu: "#1f6feb",
  orange: "#e07a00",
  gris: "#5b6470",
  rouge: "#c62828",
} as const;

export type Couleur = keyof typeof COULEURS;

export function GrosBouton(p: {
  icone: string;
  label: string; // texte court, pour l'aidant et l'accessibilité
  description: string; // phrase dite à l'appui long
  couleur: Couleur;
  onPress: () => void;
  onDecrire: (description: string) => void;
  grand?: boolean;
  desactive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.label}
      accessibilityHint={p.description}
      disabled={p.desactive}
      onPress={p.onPress}
      onLongPress={() => p.onDecrire(p.description)}
      style={({ pressed }) => [
        styles.bouton,
        { backgroundColor: COULEURS[p.couleur], opacity: p.desactive ? 0.4 : pressed ? 0.8 : 1 },
        p.grand && styles.grand,
      ]}
    >
      <View style={styles.contenu}>
        <Text style={[styles.icone, p.grand && { fontSize: 72 }]}>{p.icone}</Text>
        <Text style={styles.label}>{p.label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bouton: { borderRadius: 24, paddingVertical: 18, paddingHorizontal: 16, minHeight: 96, justifyContent: "center" },
  grand: { minHeight: 220 },
  contenu: { alignItems: "center", gap: 6 },
  icone: { fontSize: 40 },
  label: { color: "white", fontSize: 20, fontWeight: "700", textAlign: "center" },
});
