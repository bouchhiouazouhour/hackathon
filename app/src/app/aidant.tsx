// Mode aidant : un proche (qui sait lire) règle la langue et enregistre une personne de confiance.
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import type { Langue } from "@shared/types";
import { usePrefs } from "@/lib/prefs-context";
import { toutEffacer } from "@/lib/stockage";
import { DRAPEAU } from "@/components/cartes";
import { taire } from "@/lib/voix";
import { C, POLICE } from "@/theme";

export default function Aidant() {
  const { prefs, maj } = usePrefs();
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [langue, setLangue] = useState<Langue>("darija");
  const [texte, setTexte] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    taire();
    if (!prefs) return;
    setNom(prefs.proche?.nom ?? "");
    setTel(prefs.proche?.telephone ?? "");
    setLangue(prefs.langue);
    setTexte(prefs.afficher_texte);
    setDemo(prefs.mode_demo);
  }, [prefs]);

  async function enregistrer() {
    const chiffres = tel.replace(/\D/g, "");
    const international = chiffres.length === 8 ? "216" + chiffres : chiffres;
    if (chiffres && international.length < 10) return Alert.alert("Numéro invalide", "Exemple : 22 123 456");
    await maj({ langue, afficher_texte: texte, mode_demo: demo, proche: chiffres ? { nom: nom.trim() || "Proche", telephone: international } : null });
    router.replace("/");
  }

  function effacer() {
    Alert.alert("Tout effacer ?", "Langue, proche et rappels enregistrés sur ce téléphone.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Effacer",
        style: "destructive",
        onPress: async () => {
          await toutEffacer();
          await maj({ onboarding_fait: false, proche: null, conditions_version: 0 });
          router.replace("/onboarding");
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.titre}>Réglages (pour la personne qui aide)</Text>

      <Text style={styles.label}>Langue de la voix</Text>
      <View style={styles.ligne}>
        {(["darija", "ar", "fr"] as Langue[]).map((l) => (
          <Pressable key={l} onPress={() => setLangue(l)} style={[styles.choix, langue === l && styles.choixActif]}>
            <Text style={[styles.choixTexte, langue === l && { color: "white" }]}>{DRAPEAU[l]} {{ darija: "Darija", ar: "Arabe", fr: "Français" }[l]}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.ligneOption}>
        <Text style={[styles.label, { flex: 1, marginTop: 0 }]}>Afficher aussi le texte du résumé</Text>
        <Switch value={texte} onValueChange={setTexte} trackColor={{ true: C.olivier }} />
      </View>

      <View style={styles.ligneOption}>
        <Text style={[styles.label, { flex: 1, marginTop: 0 }]}>Mode démo : le rappel sonne 10 secondes après le ✓ (pour la présentation)</Text>
        <Switch value={demo} onValueChange={setDemo} trackColor={{ true: C.terracotta }} />
      </View>

      <Text style={styles.label}>Personne de confiance (WhatsApp)</Text>
      <TextInput style={styles.champ} placeholder="Nom (ex : Maman)" value={nom} onChangeText={setNom} />
      <TextInput style={styles.champ} placeholder="Téléphone (ex : 22 123 456)" keyboardType="phone-pad" value={tel} onChangeText={setTel} />
      <Text style={styles.aide}>
        L'app ne lui enverra jamais rien toute seule. Elle prépare un message, et c'est l'utilisateur qui l'envoie.
      </Text>

      <Pressable style={[styles.bouton, { backgroundColor: C.olivier }]} onPress={enregistrer}>
        <Text style={styles.boutonTexte}>Enregistrer</Text>
      </Pressable>
      <Pressable style={[styles.bouton, { backgroundColor: C.bleu }]} onPress={() => router.push({ pathname: "/conditions", params: { relire: "1" } })}>
        <Text style={styles.boutonTexte}>خصوصية · Confidentialité</Text>
      </Pressable>
      <Pressable style={[styles.bouton, { backgroundColor: C.terracotta }]} onPress={effacer}>
        <Text style={styles.boutonTexte}>Tout effacer de ce téléphone</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingTop: 56, gap: 12 },
  titre: { fontSize: 24, fontFamily: POLICE.gras, color: C.encre },
  label: { fontSize: 16, fontFamily: POLICE.demi, color: C.encre, marginTop: 8 },
  ligneOption: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  ligne: { flexDirection: "row", gap: 8 },
  choix: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: "#ccc", backgroundColor: "white", alignItems: "center" },
  choixActif: { backgroundColor: C.olivier, borderColor: C.olivier },
  choixTexte: { fontSize: 16, fontFamily: POLICE.demi },
  champ: { fontFamily: POLICE.normal, backgroundColor: "white", borderRadius: 20, borderWidth: 1, borderColor: "#ccc", padding: 14, fontSize: 18 },
  aide: { color: "#555", fontSize: 14 },
  bouton: { padding: 18, borderRadius: 32, alignItems: "center", marginTop: 8 },
  boutonTexte: { color: "white", fontSize: 18, fontFamily: POLICE.gras },
});
