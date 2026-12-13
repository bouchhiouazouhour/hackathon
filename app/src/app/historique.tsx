// Historique Galet : une carte par papier déjà photographié (icône du type, montant, date limite).
// Toucher une carte réaffiche le résultat et relit le résumé, sans rappeler Claude.
// Les rappels à venir sont affichés sur la carte ; ✗ deux fois de suite pour en annuler un.
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import type { Rappel } from "@shared/types";
import { Rond } from "@/components/rond";
import { Icone } from "@/components/icones";
import { Calendrier, formatMontant, iconeType, montantPrincipal } from "@/components/cartes";
import { actionsLocales, afficherDocument } from "@/lib/analyse";
import { lireHistorique, supprimerDocument, type DocHistorique } from "@/lib/historique";
import { annulerRappel, dateLimite, rappelsActifs } from "@/lib/rappels";
import { usePrefs } from "@/lib/prefs-context";
import { parler, taire } from "@/lib/voix";
import { dire } from "@/lib/phrases";
import { C, POLICE, ombre } from "@/theme";

export default function Historique() {
  const { prefs } = usePrefs();
  const insets = useSafeAreaInsets();
  const langue = prefs?.langue ?? "darija";
  const [docs, setDocs] = useState<DocHistorique[] | null>(null);
  const [rappels, setRappels] = useState<Rappel[]>([]);
  const [arme, setArme] = useState<string | null>(null); // rappel ou document en attente de confirmation

  const charger = useCallback(async () => {
    const [h, r] = await Promise.all([lireHistorique(), rappelsActifs()]);
    setDocs(h);
    setRappels(r);
    return h;
  }, []);

  useFocusEffect(
    useCallback(() => {
      charger().then((h) => parler(dire(h.length ? "historique" : "historique_vide", langue), langue));
      return () => taire();
    }, [charger, langue]),
  );

  const decrire = (t: string) => parler(t, langue);

  async function ouvrir(d: DocHistorique) {
    taire();
    const resultat = {
      analyse: d.analyse,
      verification: { resume_remplace: false, chiffres_inconnus: [], avertissements: [] },
      modele: "historique",
      ms: 0,
    };
    await afficherDocument(resultat, actionsLocales(d.analyse), d.id);
    router.push("/resultat");
  }

  async function annuler(r: Rappel) {
    if (arme !== r.id) {
      setArme(r.id);
      return parler(dire("rappel_annuler", langue), langue);
    }
    setArme(null);
    await annulerRappel(r.id);
    await charger();
    parler(dire("rappel_annule", langue), langue);
  }

  async function supprimer(d: DocHistorique) {
    const cle = `doc:${d.id}`;
    if (arme !== cle) {
      setArme(cle);
      return parler(dire("doc_supprimer", langue), langue);
    }
    setArme(null);
    await supprimerDocument(d.id);
    await charger();
    parler(dire("doc_supprime", langue), langue);
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.entete}>
        <Rond label="Retour" icone="retour" onPress={() => router.replace("/")} onDecrire={decrire} ombre={null} />
        <View style={styles.pastille} accessible accessibilityRole="image" accessibilityLabel={dire("historique", langue)}>
          <Icone nom="horloge" taille={34} />
        </View>
        <Rond label={dire("historique", langue)} icone="haut-parleur" onPress={() => parler(dire(docs?.length ? "historique" : "historique_vide", langue), langue)}
          onDecrire={decrire} ombre={null} style={{ marginLeft: "auto" }} />
        <Rond label="خصوصية" icone="tampon" onPress={() => router.push({ pathname: "/conditions", params: { relire: "1" } })} onDecrire={decrire} ombre={null} />
      </View>

      {docs && docs.length === 0 ? (
        <View style={styles.vide} accessible accessibilityLabel={dire("historique_vide", langue)}>
          <Icone nom="fichier" taille={110} couleur={C.galet} />
        </View>
      ) : (
        <FlatList
          data={docs ?? []}
          keyExtractor={(d) => d.id}
          contentContainerStyle={{ gap: 14, paddingBottom: 12 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: d }) => {
            const m = montantPrincipal(d.analyse);
            const limite = dateLimite(d.analyse) ?? d.analyse.dates.filter((x) => x.date).sort((x, y) => y.date.localeCompare(x.date))[0];
            const siens = rappels.filter((r) => r.document_id === d.id).sort((x, y) => x.date_rappel.localeCompare(y.date_rappel));
            return (
              <View style={[styles.carte, ombre()]}>
                <View style={styles.ligne}>
                <Pressable accessibilityRole="button" accessibilityLabel={d.analyse.resume} onPress={() => ouvrir(d)}
                  onLongPress={() => decrire(d.analyse.resume)} style={({ pressed }) => [styles.ligne, { flex: 1 }, pressed && { opacity: 0.7 }]}>
                  <View style={styles.type}><Icone nom={iconeType(d.analyse)} taille={34} /></View>
                  <View style={{ flex: 1 }}>
                    {m ? (
                      <Text style={styles.montant} numberOfLines={1}>
                        {formatMontant(m.valeur, m.devise)} <Text style={styles.devise}>{m.devise === "TND" ? "DT" : m.devise}</Text>
                      </Text>
                    ) : (
                      <Icone nom="fichier" taille={34} couleur={C.encre} />
                    )}
                  </View>
                  {limite && <Calendrier iso={limite.date} echelle={0.6} label={limite.quoi} />}
                  <Icone nom="play" taille={26} couleur={C.olivier} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={dire("doc_supprimer", langue)} hitSlop={6}
                  onPress={() => supprimer(d)} onLongPress={() => decrire(dire("doc_supprimer", langue))}
                  style={({ pressed }) => [styles.effacer, arme === `doc:${d.id}` && styles.effacerArme, pressed && { transform: [{ scale: 0.94 }] }]}>
                  <Icone nom="poubelle" taille={24} couleur={arme === `doc:${d.id}` ? C.blanc : C.terracotta} epaisseur={2.4} />
                </Pressable>
                </View>

                {siens.length > 0 && (
                  <View style={styles.rappels}>
                    {siens.map((r) => {
                      const dt = new Date(r.date_rappel);
                      const jour = `${dt.getDate()}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
                      return (
                        <View key={r.id} style={styles.puce} accessible accessibilityLabel={r.message}>
                          <Icone nom="cloche" taille={22} couleur={C.bleu} />
                          <Text style={styles.jour}>{jour}</Text>
                          <Pressable accessibilityRole="button" accessibilityLabel={dire("rappel_annuler", langue)} hitSlop={10}
                            onPress={() => annuler(r)} style={[styles.annuler, arme === r.id && { backgroundColor: C.terracotta }]}>
                            <Icone nom={arme === r.id ? "oui" : "non"} taille={18} couleur={arme === r.id ? C.blanc : C.encre} epaisseur={3} />
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 22, gap: 16, backgroundColor: C.fond },
  entete: { flexDirection: "row", alignItems: "center", gap: 12 },
  pastille: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.soleil, alignItems: "center", justifyContent: "center" },
  vide: { flex: 1, alignItems: "center", justifyContent: "center" },
  carte: { backgroundColor: C.blanc, borderRadius: 30, padding: 14, gap: 10 },
  ligne: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72 },
  type: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.galetClair, alignItems: "center", justifyContent: "center" },
  montant: { fontFamily: POLICE.gras, fontSize: 26, color: C.encre },
  devise: { fontFamily: POLICE.demi, fontSize: 16, color: C.encre },
  rappels: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  puce: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.fond, borderRadius: 22, paddingVertical: 6, paddingLeft: 10, paddingRight: 6 },
  jour: { fontFamily: POLICE.gras, fontSize: 17, color: C.encre },
  // Bouton poubelle dans la carte (pas en débord) : galet clair, rouge plein au 1er appui = « appuie encore pour effacer ».
  effacer: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.fond, alignItems: "center", justifyContent: "center" },
  effacerArme: { backgroundColor: C.terracotta, boxShadow: `0px 0px 0px 6px ${C.terracotta}33` },
  annuler: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.blanc, alignItems: "center", justifyContent: "center" },
});
