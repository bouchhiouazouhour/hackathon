// Bouton rond Galet : appui court = action, appui long = le bouton se décrit à voix haute.
import type { ReactNode } from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import { C } from "@/theme";
import { Icone, type NomIcone } from "./icones";

export function Rond(p: {
  label: string; // lu par le lecteur d'écran et à l'appui long
  onPress: () => void;
  onDecrire?: (label: string) => void;
  taille?: number; // diamètre, 64 minimum
  fond?: string;
  couleur?: string;
  icone?: NomIcone;
  tailleIcone?: number;
  epaisseur?: number;
  bordure?: string;
  ombre?: string | null;
  desactive?: boolean;
  style?: ViewStyle;
  children?: ReactNode;
}) {
  const d = Math.max(64, p.taille ?? 64);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.label}
      disabled={p.desactive}
      onPress={p.onPress}
      onLongPress={() => p.onDecrire?.(p.label)}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: p.fond ?? C.blanc,
          alignItems: "center",
          justifyContent: "center",
          opacity: p.desactive ? 0.35 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          borderWidth: p.bordure ? 5 : 0,
          borderColor: p.bordure,
        },
        p.ombre !== null && { boxShadow: `0px 5px 0px ${p.ombre ?? "rgba(43,33,24,0.18)"}` },
        p.style,
      ]}
    >
      {p.icone ? (
        <Icone nom={p.icone} taille={p.tailleIcone ?? Math.round(d * 0.46)} couleur={p.couleur ?? C.encre} epaisseur={p.epaisseur} />
      ) : (
        <View>{p.children}</View>
      )}
    </Pressable>
  );
}
