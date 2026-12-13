// Icônes à trait rond (même dessin que la maquette Galet), en react-native-svg.
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { C } from "@/theme";

export type NomIcone =
  | "haut-parleur" | "reglages" | "retour" | "pause" | "play" | "reecouter" | "cloche" | "telephone"
  | "proche" | "oui" | "non" | "argent" | "attention" | "horloge" | "plus" | "eclair" | "goutte"
  | "pilule" | "banque" | "tampon" | "fichier" | "image" | "maison" | "poubelle";

const TRACES: Record<NomIcone, React.ReactNode> = {
  "haut-parleur": (<><Path d="M11 5 6 9H2v6h4l5 4V5z" /><Path d="M15.5 8.5a5 5 0 0 1 0 7" /><Path d="M19 5a10 10 0 0 1 0 14" /></>),
  reglages: (<><Path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><Circle cx="15" cy="6" r="2" /><Circle cx="9" cy="12" r="2" /><Circle cx="17" cy="18" r="2" /></>),
  retour: <Path d="m15 18-6-6 6-6" />,
  pause: (<><Rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" /><Rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" /></>),
  play: <Path d="M7 4.5v15l12-7.5z" fill="currentColor" />,
  reecouter: (<><Path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><Path d="M3 3v5h5" /></>),
  cloche: (<><Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>),
  telephone: <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  proche: (<><Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><Circle cx="9" cy="7" r="4" /><Path d="M22 21v-2a4 4 0 0 0-3-3.9" /><Path d="M16 3.1a4 4 0 0 1 0 7.8" /></>),
  oui: <Path d="M20 6 9 17l-5-5" />,
  non: <Path d="M18 6 6 18M6 6l12 12" />,
  argent: (<><Rect x="2" y="6" width="20" height="12" rx="2" /><Circle cx="12" cy="12" r="2.5" /><Path d="M6 12h.01M18 12h.01" /></>),
  attention: (<><Path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z" /><Path d="M12 9v4" /><Path d="M12 17h.01" /></>),
  horloge: (<><Circle cx="12" cy="12" r="10" /><Path d="M12 6v6l4 2" /></>),
  plus: <Path d="M12 5v14M5 12h14" />,
  eclair: <Path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" fill="currentColor" />,
  goutte: <Path d="M12 2.7s-6.5 7-6.5 11.8a6.5 6.5 0 0 0 13 0C18.5 9.7 12 2.7 12 2.7z" fill="currentColor" />,
  pilule: (<><Path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z" /><Path d="m8.5 8.5 7 7" /></>),
  banque: (<><Path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10" /><Path d="M12 3 3 8h18z" /></>),
  tampon: (<><Path d="M5 22h14" /><Path d="M19 14H5a2 2 0 0 0-2 2v3h18v-3a2 2 0 0 0-2-2z" /><Path d="M9 14V9a3 3 0 1 1 6 0v5" /></>),
  fichier: (<><Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><Path d="M14 2v6h6" /></>),
  image: (<><Rect x="3" y="3" width="18" height="18" rx="3" /><Circle cx="9" cy="9" r="2" /><Path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></>),
  poubelle: (<><Path d="M3 6h18" /><Path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><Path d="M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14" /><Path d="M10 11v6M14 11v6" /></>),
  maison: (<><Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></>),
};

export function Icone({ nom, taille = 30, couleur = C.encre, epaisseur = 2.4 }: {
  nom: NomIcone; taille?: number; couleur?: string; epaisseur?: number;
}) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" color={couleur} fill="none" stroke={couleur}
      strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round">
      <G>{TRACES[nom]}</G>
    </Svg>
  );
}

// Illustration « papier qui parle » du gros bouton d'accueil.
export function PapierQuiParle({ largeur = 190 }: { largeur?: number }) {
  return (
    <Svg width={largeur} height={(largeur * 100) / 120} viewBox="0 0 120 100">
      <G rotation={-6} origin="40, 50">
        <Path d="M14 8h40l14 14v66a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill={C.blanc} />
        <Path d="M54 8v14h14" fill={C.galet} />
        <Path d="M20 34h36M20 46h40M20 58h30M20 70h38" stroke={C.lignes} strokeWidth={5} strokeLinecap="round" />
      </G>
      <Path d="M86 38a16 16 0 0 1 0 24M96 28a30 30 0 0 1 0 44M106 18a44 44 0 0 1 0 64" fill="none" stroke={C.blanc} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}

// Forme de galet décorative en fond d'écran.
export function Galet({ taille, couleur = C.galet, style }: { taille: number; couleur?: string; style?: object }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 200 200" style={[{ position: "absolute" }, style]} pointerEvents="none">
      <Path d="M44 30c30-28 92-30 122 6s30 92-6 122-96 34-126 0S14 58 44 30z" fill={couleur} />
    </Svg>
  );
}
