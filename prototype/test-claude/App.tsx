import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as Speech from "expo-speech";
import Constants from "expo-constants";

type Langue = "fr" | "ar" | "darija";

// Adresse du serveur local (server/index.mjs). Par défaut : l'IP de ton PC,
// devinée à partir de l'adresse d'Expo. Tu peux la forcer avec EXPO_PUBLIC_API_URL dans .env.
function urlServeur(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const hostUri = Constants.expoConfig?.hostUri ?? "";
  const host = hostUri.split(":")[0] || "localhost";
  return `http://${host}:3001`;
}

const VOIX: Record<Langue, string> = { fr: "fr-FR", ar: "ar-SA", darija: "ar-SA" };

export default function App() {
  const [photo, setPhoto] = useState<{ uri: string; base64: string; w: number; h: number } | null>(null);
  const [langue, setLangue] = useState<Langue>("darija");
  const [chargement, setChargement] = useState(false);
  const [resultat, setResultat] = useState<any>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  async function choisir(source: "camera" | "galerie") {
    setErreur(null);
    setResultat(null);
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setErreur("Permission caméra refusée.");
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
    const res =
      source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (res.canceled || !res.assets[0]) return;

    // Réduction à 1568 px max sur le grand côté, JPEG qualité 0,7
    const a = res.assets[0];
    const max = 1568;
    const ctx = ImageManipulator.manipulate(a.uri);
    if (Math.max(a.width, a.height) > max) {
      ctx.resize(a.width >= a.height ? { width: max } : { height: max });
    }
    const img = await ctx.renderAsync();
    const saved = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    setPhoto({ uri: saved.uri, base64: saved.base64 ?? "", w: saved.width, h: saved.height });
  }

  async function analyser() {
    if (!photo) return;
    setChargement(true);
    setErreur(null);
    setResultat(null);
    const debut = Date.now();
    try {
      const r = await fetch(`${urlServeur()}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: photo.base64, langue }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.erreur ?? `Erreur ${r.status}`);
      setResultat({ ...data, ms_total: Date.now() - debut });
      lire(data.analyse?.resume);
    } catch (e: any) {
      setErreur(
        `${e?.message ?? e}\n\nServeur appelé : ${urlServeur()}\nVérifie que "npm run dev" tourne sur le PC et que le téléphone est sur le même Wi-Fi.`
      );
    } finally {
      setChargement(false);
    }
  }

  function lire(texte?: string) {
    if (!texte) return;
    Speech.stop();
    Speech.speak(texte, { language: VOIX[langue], rate: 0.9 });
  }

  return (
    <View style={styles.page}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.contenu}>
        <Text style={styles.titre}>Test Claude vision</Text>
        <Text style={styles.petit}>Serveur : {urlServeur()}</Text>

        <View style={styles.ligne}>
          <Bouton label="📷 Photo" onPress={() => choisir("camera")} />
          <Bouton label="🖼️ Galerie" onPress={() => choisir("galerie")} />
        </View>

        <View style={styles.ligne}>
          {(["darija", "ar", "fr"] as Langue[]).map((l) => (
            <Bouton key={l} label={l} actif={langue === l} onPress={() => setLangue(l)} />
          ))}
        </View>

        {photo && (
          <>
            <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="contain" />
            <Text style={styles.petit}>
              {photo.w}x{photo.h} px, environ {Math.round((photo.base64.length * 0.75) / 1024)} Ko
            </Text>
            <Bouton label="🤖 Analyser avec Claude" onPress={analyser} gros />
          </>
        )}

        {chargement && <ActivityIndicator size="large" style={{ marginTop: 20 }} />}
        {erreur && <Text style={styles.erreur}>{erreur}</Text>}

        {resultat && (
          <View style={styles.carte}>
            <Text style={styles.resume}>{resultat.analyse?.resume}</Text>
            <View style={styles.ligne}>
              <Bouton label="🔊 Relire" onPress={() => lire(resultat.analyse?.resume)} />
              <Bouton label="⏹️ Stop" onPress={() => Speech.stop()} />
            </View>
            <Text style={styles.petit}>
              Total {resultat.ms_total} ms (Claude {resultat.ms} ms), {resultat.usage?.input_tokens} tokens entrée,{" "}
              {resultat.usage?.output_tokens} sortie, modèle {resultat.model}
            </Text>
            <Text selectable style={styles.json}>
              {JSON.stringify(resultat.analyse, null, 2)}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Bouton(p: { label: string; onPress: () => void; actif?: boolean; gros?: boolean }) {
  return (
    <Pressable
      onPress={p.onPress}
      style={[styles.bouton, p.actif && styles.boutonActif, p.gros && styles.boutonGros]}
    >
      <Text style={[styles.boutonTexte, p.actif && { color: "white" }]}>{p.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f5f5" },
  contenu: { padding: 16, paddingTop: 48, gap: 12 },
  titre: { fontSize: 24, fontWeight: "700" },
  petit: { fontSize: 12, color: "#666" },
  ligne: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  bouton: { backgroundColor: "white", borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: "#ccc" },
  boutonActif: { backgroundColor: "#1f6feb", borderColor: "#1f6feb" },
  boutonGros: { backgroundColor: "#ffd33d", borderColor: "#e0b000", alignItems: "center" },
  boutonTexte: { fontSize: 16, fontWeight: "600" },
  image: { width: "100%", height: 300, backgroundColor: "#ddd", borderRadius: 8 },
  erreur: { color: "#b00020", fontSize: 14 },
  carte: { backgroundColor: "white", borderRadius: 10, padding: 12, gap: 10 },
  resume: { fontSize: 18, lineHeight: 26 },
  json: { fontFamily: "monospace", fontSize: 12 },
});
