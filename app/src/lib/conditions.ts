// Conditions d'utilisation et confidentialité, texte fourni par l'équipe, corrigé pour ne promettre que ce que le code fait :
// pas de chiffrement local (« protégée » retiré), pas de durée fournisseur vérifiée (« 30 jours » retiré).
// Lues à voix haute au premier lancement ; l'app ne continue qu'après l'accord (bouton vert).
import type { Langue } from "@shared/types";

export const VERSION_CONDITIONS = 1; // à augmenter si le texte change : l'accord sera redemandé

export const CONDITIONS: Record<Langue, { titre: string; points: string[]; accord: string }> = {
  darija: {
    titre: "شروط ainIA",
    points: [
      "ainIA يقراك فاتورة الضو والماء والتليفون بالصوت، ويفكرك بنهار الخلاص.",
      "كي تصوّر فاتورة، التصويرة تتبعث لخدمة ذكاء اصطناعي باش نقراوهالك برك.",
      "ما نبيعوهاش، ما نعطيوهاش لحد، وما نستعملوهاش باش نعلّمو الذكاء الاصطناعي.",
      "احنا ما نخليو عندنا في السيرفرات متاعنا لا التصويرة لا الفاتورة.",
      "الفواتير تتخزن كان في تليفونك. التليفون يخلي آخر 30 فاتورة برك: الفاتورة رقم 31 تفسخ الأولى.",
      "تنجم إنت ولا واحد من عايلتك تفسخو كل شي وقت ما تحبو.",
      "تنجم تعاود تسمع الكلام هذا من الزر \"خصوصية\".",
    ],
    // Phrase fournie : « موافق؟ قول "إيه" ولا اضغط على الزر الأخضر. » La reconnaissance vocale n'existe pas
    // encore dans l'app : on ne dit pas « قول إيه » tant qu'elle n'écoute pas.
    accord: "موافق؟ اضغط على الزر الأخضر.",
  },
  fr: {
    titre: "Conditions d'utilisation d'ainIA",
    points: [
      "ainIA lit à voix haute vos factures d'électricité, d'eau et de téléphone, et vous rappelle la date de paiement.",
      "Quand vous photographiez une facture, la photo est envoyée à un service d'intelligence artificielle, seulement pour la lire.",
      "Nous ne la vendons pas, nous ne la donnons à personne et nous ne l'utilisons pas pour entraîner l'intelligence artificielle.",
      "ainIA ne garde ni la photo ni le contenu de vos factures sur ses serveurs.",
      "Vos factures sont enregistrées uniquement sur votre téléphone. Seules les 30 dernières sont gardées : la 31e efface la plus ancienne.",
      "Vous, ou un proche qui vous aide, pouvez tout effacer à tout moment.",
      "Vous pouvez réécouter ces conditions avec le bouton « خصوصية ».",
    ],
    accord: "D'accord ? Appuie sur le bouton vert.",
  },
  ar: {
    titre: "شروط استعمال تطبيق \"ainIA\"",
    points: [
      "يقرأ \"ainIA\" بصوت عالٍ فواتير الكهرباء والماء والهاتف، ويذكّرك بآخر أجل للدفع.",
      "عندما تصوّر فاتورة، تُرسل الصورة إلى خدمة ذكاء اصطناعي لقراءتها فقط.",
      "لا نبيعها، ولا نعطيها لأحد، ولا نستعملها لتدريب الذكاء الاصطناعي.",
      "لا يحتفظ \"ainIA\" بالصورة ولا بمحتوى فواتيرك على خوادمه.",
      "تُحفظ فواتيرك على هاتفك فقط، ويُحتفظ بآخر 30 فاتورة فقط: الفاتورة رقم 31 تحذف أقدم فاتورة.",
      "يمكنك أنت، أو أحد أقاربك ممّن يساعدك، حذف كل شيء في أي وقت.",
      "يمكنك الاستماع إلى هذه الشروط من جديد عبر الزر \"خصوصية\".",
    ],
    accord: "موافق؟ اضغط على الزر الأخضر.",
  },
};

export function texteConditions(l: Langue, avecAccord: boolean): string {
  const c = CONDITIONS[l];
  return [c.titre + ".", ...c.points.map((p, i) => `${i + 1}. ${p}`), avecAccord ? c.accord : ""].filter(Boolean).join(" ");
}
