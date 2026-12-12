// Direction « Galet » : formes rondes, vert olivier, aucun mot à l'écran (seulement icônes et chiffres).
export const C = {
  fond: "#F6EEDF",
  galet: "#EADBC2", // formes décoratives et ombres douces
  galetClair: "#F0E2C8",
  encre: "#2B2118",
  blanc: "#FFFFFF",
  olivier: "#2F7D4A",
  olivierHalo: "#D7E6D3",
  olivierHaloOmbre: "#C5D9C0",
  lignes: "#B9CDB4",
  bleu: "#2557A7",
  soleil: "#F2C14E",
  terracotta: "#B8461F",
  terracottaOmbre: "#8E3416",
} as const;

export const POLICE = {
  normal: "ReadexPro_400Regular",
  demi: "ReadexPro_600SemiBold",
  gras: "ReadexPro_700Bold",
} as const;

// Ombre « posée » des maquettes : un décalage vers le bas, sans flou.
export const ombre = (couleur: string = C.galet, y = 6) => ({ boxShadow: `0px ${y}px 0px ${couleur}` });
