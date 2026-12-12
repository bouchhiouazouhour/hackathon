// Premier lancement : l'app parle tout de suite. Vert = commencer seul, bleu = mode aidant.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import type { Langue } from "@shared/types";
import { GrosBouton } from "@/components/gros-bouton";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";

const LANGUES: { l: Langue; icone: string; label: string }[] = [
  { l: "darija", icone: "🇹🇳", label: "تونسي" },
  { l: "ar", icone: "📖", label: "عربي" },
  { l: "fr", icone: "🇫🇷", label: "Français" },
];

export default function Onboarding() {
  const { maj } = usePrefs();
  const [langue, setLangue] = useState<Langue>("darija");

  useEffect(() => {
    parler(dire("bienvenue", langue), langue);
    return () => taire();
  }, [langue]);

  const decrire = (t: string) => parler(t, langue);

  async function terminer(aidant: boolean) {
    taire();
    await maj({ onboarding_fait: true, langue });
    router.replace(aidant ? "/aidant" : "/");
  }

  return (
    <View style={styles.page}>
      <View style={styles.langues}>
        {LANGUES.map((x) => (
          <View key={x.l} style={{ flex: 1 }}>
            <GrosBouton
              icone={x.icone}
              label={x.label}
              description={x.label}
              couleur={langue === x.l ? "orange" : "gris"}
              onPress={() => setLangue(x.l)}
              onDecrire={decrire}
            />
          </View>
        ))}
      </View>
      <View style={styles.bas}>
        <GrosBouton icone="🤝" label="Quelqu'un m'aide" description={dire("bienvenue", langue)} couleur="bleu" onPress={() => terminer(true)} onDecrire={decrire} />
        <GrosBouton grand icone="▶️" label="Commencer" description={dire("bienvenue", langue)} couleur="vert" onPress={() => terminer(false)} onDecrire={decrire} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, paddingTop: 56 },
  langues: { flexDirection: "row", gap: 10 },
  bas: { flex: 1, justifyContent: "flex-end", gap: 16, paddingBottom: 24 },
});
