// Toutes les phrases dites par l'app, dans les 3 langues. Les non-techniques peuvent corriger la darija ici.
import type { Langue } from "@shared/types";

type Cle =
  | "bienvenue"
  | "accueil"
  | "aide"
  | "analyse_en_cours"
  | "erreur_reseau"
  | "rappel_propose"
  | "rappel_cree"
  | "rappel_deja"
  | "pas_de_date"
  | "appel"
  | "proche"
  | "pas_de_proche"
  | "photo_annulee";

export const PHRASES: Record<Cle, Record<Langue, string>> = {
  bienvenue: {
    darija:
      "مرحبا بيك. هاذا التطبيق يقرالك أوراقك ويفسرهالك. اضغط على الدورة الخضراء الكبيرة في الوسط باش تبدا. كان عندك شكون يعاونك، اضغط على الدورة الزرقاء الفوق.",
    ar: "مرحبا بك. هذا التطبيق يقرأ أوراقك ويشرحها لك. اضغط على الدائرة الخضراء الكبيرة في الوسط لتبدأ. إذا كان معك شخص يساعدك، اضغط على الدائرة الزرقاء في الأعلى.",
    fr: "Bienvenue. Cette application lit tes papiers et te les explique. Appuie sur le grand rond vert au milieu pour commencer. Si quelqu'un t'aide, appuie sur le rond bleu en haut.",
  },
  accueil: {
    darija: "اضغط على الزر الأخضر الكبير باش تصوّر ورقة.",
    ar: "اضغط على الزر الأخضر الكبير لتصوير ورقة.",
    fr: "Appuie sur le grand bouton vert pour photographier un papier.",
  },
  aide: {
    darija:
      "الزر الأخضر الكبير يصوّر ورقة. حط الورقة على طاولة، فما ضو، وصوّرها كاملة. كان تضغط مطوّل على أي زر، يقولك شنوّة يعمل.",
    ar: "الزر الأخضر الكبير يصور ورقة. ضع الورقة على طاولة في مكان مضيء وصورها كاملة. إذا ضغطت مطولا على أي زر، يقول لك ماذا يفعل.",
    fr: "Le grand bouton vert photographie un papier. Pose le papier sur une table, avec de la lumière, et prends-le en entier. Si tu appuies longtemps sur un bouton, il te dit ce qu'il fait.",
  },
  analyse_en_cours: {
    darija: "استنّى شوية، نقرا في الورقة.",
    ar: "انتظر قليلا، أنا أقرأ الورقة.",
    fr: "Attends un peu, je lis le papier.",
  },
  erreur_reseau: {
    darija: "ما نجمتش نقرا الورقة. ثبّت في الإنترنت وعاود.",
    ar: "لم أستطع قراءة الورقة. تحقق من الإنترنت وأعد المحاولة.",
    fr: "Je n'ai pas pu lire le papier. Vérifie internet et réessaie.",
  },
  rappel_propose: {
    darija: "نحب نفكّرك قبل آخر أجل. اضغط على الزر الأخضر باش تقبل.",
    ar: "أريد أن أذكرك قبل آخر أجل. اضغط على الزر الأخضر للموافقة.",
    fr: "Je peux te le rappeler avant la date limite. Appuie sur le bouton vert pour accepter.",
  },
  rappel_deja: {
    darija: "الرابل هاذا راهو محطوط من قبل. ما يلزمكش تعاود.",
    ar: "هذا التذكير مبرمج من قبل. لا داعي لإعادته.",
    fr: "Ce rappel est déjà programmé. Pas besoin de recommencer.",
  },
  rappel_cree: {
    darija: "باهي، باش نفكّرك.",
    ar: "حسنا، سأذكرك.",
    fr: "D'accord, je te le rappellerai.",
  },
  pas_de_date: {
    darija: "ما لقيتش تاريخ في الورقة.",
    ar: "لم أجد تاريخا في الورقة.",
    fr: "Je n'ai pas trouvé de date sur le papier.",
  },
  appel: {
    darija: "باش نحلّك التليفون. انت اللي تقرر تعيّط ولا لا.",
    ar: "سأفتح لك الهاتف. أنت من يقرر الاتصال.",
    fr: "J'ouvre le téléphone. C'est toi qui décides d'appeler.",
  },
  proche: {
    darija: "باش نحضّر ميساج للشخص اللي تثق فيه. انت اللي تبعثو.",
    ar: "سأحضر رسالة للشخص الذي تثق به. أنت من يرسلها.",
    fr: "Je prépare un message pour ta personne de confiance. C'est toi qui l'envoies.",
  },
  pas_de_proche: {
    darija: "ما فماش شخص مسجّل. خلّي حد يعاونك يسجّلو.",
    ar: "لا يوجد شخص مسجل. اطلب من أحد أن يساعدك في تسجيله.",
    fr: "Aucune personne de confiance enregistrée. Demande à quelqu'un de l'ajouter.",
  },
  photo_annulee: {
    darija: "ما صوّرتش. عاود كي تحب.",
    ar: "لم يتم التصوير. أعد المحاولة متى شئت.",
    fr: "Pas de photo. Recommence quand tu veux.",
  },
};

export function dire(cle: Cle, langue: Langue) {
  return PHRASES[cle][langue];
}
