"use client";
import LegalPage, { LegalDoc } from "@/components/LegalPage";

const fr: LegalDoc = {
  title: "Supprimer mon compte et mes données",
  updated: "Flixi Wassali · dernière mise à jour : 9 décembre 2026",
  intro: "Vous pouvez supprimer votre compte Flixi Wassali à tout moment, gratuitement.",
  sections: [
    { h: "Dans l'application (le plus rapide)", ul: ["Connectez-vous, puis ouvrez « Compte ».", "Descendez jusqu'à « Supprimer mon compte ».", "Confirmez en tapant SUPPRIMER. La suppression est immédiate et définitive."] },
    { h: "Si vous n'arrivez plus à vous connecter", p: ["Contactez le support (téléphone ou WhatsApp, en bas de cette page) en indiquant le numéro de téléphone du compte et votre prénom et nom. Nous supprimons le compte sous 30 jours après avoir vérifié qu'il est bien le vôtre."] },
    { h: "Ce qui est supprimé", ul: [
      "Votre nom, prénom, date de naissance, téléphone, e-mail et mot de passe.",
      "Vos contacts, notifications, messages, positions et adresses IP.",
      "Pour un transporteur : tous les documents (permis, carte grise, assurance, photos, plaque, registre de commerce).",
      "Vos annonces ouvertes, vos offres en attente et vos trajets annoncés.",
    ] },
    { h: "Ce qui est conservé", ul: [
      "L'historique des courses déjà terminées, pour l'autre partie, sans aucune information vous identifiant.",
      "Certaines données comptables (commissions), le temps exigé par la loi.",
    ] },
    { h: "Conditions", p: ["Il ne faut avoir aucune course en cours, et un transporteur doit avoir réglé ses commissions impayées. Sinon, terminez ou annulez la course, ou contactez le support."] },
  ],
};
const en: LegalDoc = {
  title: "Delete my account and data",
  updated: "Flixi Wassali · last updated: 9 December 2026",
  intro: "You can delete your Flixi Wassali account at any time, free of charge.",
  sections: [
    { h: "In the app (fastest)", ul: ["Sign in, then open “Account”.", "Scroll down to “Delete my account”.", "Confirm by typing SUPPRIMER. Deletion is immediate and permanent."] },
    { h: "If you can no longer sign in", p: ["Contact support (phone or WhatsApp, at the bottom of this page) with the phone number of the account and your first and last name. We delete the account within 30 days after checking that it is yours."] },
    { h: "What is deleted", ul: [
      "Your name, date of birth, phone, e-mail and password.",
      "Your contacts, notifications, messages, locations and IP addresses.",
      "For a carrier: all documents (licence, registration card, insurance, photos, plate, business register).",
      "Your open listings, pending offers and announced trips.",
    ] },
    { h: "What is kept", ul: [
      "The history of completed trips, for the other party, with no information identifying you.",
      "Some accounting data (commissions), for the period required by law.",
    ] },
    { h: "Conditions", p: ["You must have no trip in progress, and a carrier must have paid any outstanding commissions. Otherwise, finish or cancel the trip, or contact support."] },
  ],
};
const ar: LegalDoc = {
  title: "حذف حسابي وبياناتي",
  updated: "فليكسي وصّالي · آخر تحديث: 9 ديسمبر 2026",
  intro: "يمكنكم حذف حساب فليكسي وصّالي في أي وقت ومجانا.",
  sections: [
    { h: "داخل التطبيق (الأسرع)", ul: ["سجلوا الدخول ثم افتحوا «الحساب».", "انزلوا إلى «حذف حسابي».", "أكدوا بكتابة SUPPRIMER. الحذف فوري ونهائي."] },
    { h: "إذا لم تعودوا قادرين على الدخول", p: ["اتصلوا بالدعم (هاتف أو واتساب، أسفل هذه الصفحة) مع رقم هاتف الحساب واسمكم ولقبكم. نحذف الحساب خلال 30 يوما بعد التأكد أنه حسابكم."] },
    { h: "ما الذي يُحذف", ul: [
      "اسمكم وتاريخ ميلادكم وهاتفكم وبريدكم وكلمة مروركم.",
      "جهات اتصالكم وإشعاراتكم ورسائلكم ومواقعكم وعناوين IP.",
      "للناقل: كل الوثائق (الرخصة والبطاقة الرمادية والتأمين والصور واللوحة والسجل التجاري).",
      "إعلاناتكم المفتوحة وعروضكم المعلقة ورحلاتكم المعلنة.",
    ] },
    { h: "ما الذي يُحتفظ به", ul: [
      "سجل الرحلات المنتهية، للطرف الآخر، دون أي معلومة تدل عليكم.",
      "بعض البيانات المحاسبية (العمولات) للمدة التي يفرضها القانون.",
    ] },
    { h: "الشروط", p: ["يجب ألا تكون لديكم رحلة جارية، وعلى الناقل أن يسدد عمولاته المستحقة. وإلا أنهوا الرحلة أو ألغوها أو اتصلوا بالدعم."] },
  ],
};
export default function DeleteAccountInfo() { return <LegalPage docs={{ fr, en, ar }} />; }
