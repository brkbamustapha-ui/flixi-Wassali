"use client";
import LegalPage, { LegalDoc } from "@/components/LegalPage";

const fr: LegalDoc = {
  title: "Politique de confidentialité",
  updated: "Dernière mise à jour : 9 décembre 2026",
  intro: "Flixi Wassali (« nous ») est une application algérienne de mise en relation entre des clients qui ont une marchandise à transporter et des transporteurs indépendants. Cette page explique quelles données nous collectons, pourquoi, et comment vous les contrôlez (loi algérienne n° 18-07 sur la protection des données personnelles).",
  sections: [
    { h: "1. Données que nous collectons", ul: [
      "Compte : prénom, nom, date de naissance (19 ans minimum), numéro de téléphone, adresse e-mail, mot de passe (jamais lisible : il est chiffré).",
      "Transporteurs : type de véhicule, plaque, permis de conduire, carte grise, assurance, contrôle technique, registre de commerce / NIF, photo du véhicule et selfie, pour vérifier l'identité et la conformité avant approbation.",
      "Localisation (GPS) : position précise du téléphone. Transporteurs : pour recevoir les demandes de leur zone et suivre la livraison. Clients : seulement si vous touchez « utiliser ma position » pour remplir une adresse.",
      "Commandes : trajets, adresses, description et photos de la marchandise, prix, offres, notes et avis, signalements.",
      "Messages entre client et transporteur pendant une course, et contacts supplémentaires que vous ajoutez.",
      "Données techniques : adresse IP et informations sur l'appareil, pour la sécurité et la lutte contre la fraude.",
    ] },
    { h: "2. Pourquoi nous les utilisons", ul: [
      "Créer votre compte et vous connecter ; vérifier les transporteurs.",
      "Mettre en relation clients et transporteurs, afficher les offres, confirmer et suivre les courses.",
      "Vous envoyer des notifications (nouvelles demandes, offres, rappels), par l'application, e-mail ou SMS.",
      "Calculer les commissions, gérer les litiges et les annulations, assurer la sécurité de la plateforme.",
    ], p: ["Nous ne vendons pas vos données et nous n'affichons aucune publicité."] },
    { h: "3. Localisation : ce qui se passe exactement", p: [
      "L'application utilise la localisation uniquement lorsqu'elle est ouverte à l'écran (jamais en arrière-plan). Pour un transporteur, la position récente sert à lui montrer les demandes de sa zone et à suivre une course en cours. Vous pouvez refuser la permission dans les réglages du téléphone ; certaines fonctions (enchérir, accepter une course) ne seront alors pas disponibles.",
    ] },
    { h: "4. Avec qui nous partageons", ul: [
      "L'autre partie d'une course : son nom, prénom et téléphone ne sont visibles qu'après confirmation des deux côtés, et restent anonymes dans l'historique.",
      "Nos prestataires techniques, qui traitent les données pour notre compte : hébergement et base de données (Supabase, Vercel), envoi d'e-mails et de SMS (Resend, Twilio).",
      "Les autorités, uniquement si la loi l'exige.",
    ] },
    { h: "5. Durée de conservation", p: [
      "Vos données sont conservées tant que votre compte existe. À la suppression du compte, vos informations personnelles sont effacées ou rendues anonymes immédiatement ; l'historique des courses de l'autre partie reste, sans votre identité. Certaines données comptables (commissions) peuvent être gardées le temps exigé par la loi.",
    ] },
    { h: "6. Sécurité", p: ["Les échanges sont chiffrés (HTTPS), les mots de passe sont chiffrés, l'accès aux données est limité par compte et par rôle, et les documents des transporteurs ne sont visibles que de l'équipe de vérification."] },
    { h: "7. Vos droits", ul: [
      "Accéder à vos données et les corriger dans « Mon compte ».",
      "Supprimer votre compte à tout moment : « Mon compte » → « Supprimer mon compte », ou en suivant la page « Supprimer mon compte ».",
      "Retirer l'autorisation de localisation dans les réglages de votre téléphone.",
      "Vous opposer à un traitement ou poser une question : contactez-nous ci-dessous.",
    ] },
    { h: "8. Enfants", p: ["L'application est réservée aux personnes de 19 ans et plus. Nous ne collectons pas sciemment de données sur des mineurs."] },
    { h: "9. Modifications et contact", p: ["Nous pouvons mettre à jour cette politique ; la date en haut de page change alors. Pour toute question sur vos données, contactez le support ci-dessous."] },
  ],
};

const en: LegalDoc = {
  title: "Privacy policy",
  updated: "Last updated: 9 December 2026",
  intro: "Flixi Wassali (“we”) is an Algerian app connecting customers who have goods to move with independent carriers. This page explains what data we collect, why, and how you control it (Algerian law no. 18-07 on personal data protection).",
  sections: [
    { h: "1. Data we collect", ul: [
      "Account: first and last name, date of birth (19+ only), phone number, e-mail address, password (never readable: it is encrypted).",
      "Carriers: vehicle type, plate, driving licence, registration card, insurance, technical inspection, business register / tax ID, vehicle photo and selfie, to verify identity and compliance before approval.",
      "Location (GPS): precise phone position. Carriers: to receive requests from their area and to track deliveries. Customers: only if you tap “use my location” to fill in an address.",
      "Orders: routes, addresses, description and photos of goods, prices, offers, ratings and reviews, reports.",
      "Messages between customer and carrier during a trip, and any extra contacts you add.",
      "Technical data: IP address and device information, for security and fraud prevention.",
    ] },
    { h: "2. Why we use it", ul: [
      "To create your account and sign you in; to verify carriers.",
      "To match customers and carriers, show offers, confirm and follow trips.",
      "To send you notifications (new requests, offers, reminders) through the app, e-mail or SMS.",
      "To calculate commissions, handle disputes and cancellations, and keep the platform safe.",
    ], p: ["We do not sell your data and we show no advertising."] },
    { h: "3. Location: exactly what happens", p: [
      "The app uses location only while it is open on screen (never in the background). For a carrier, the recent position is used to show requests from their area and to follow a trip in progress. You can refuse the permission in your phone settings; some features (bidding, accepting a trip) will then be unavailable.",
    ] },
    { h: "4. Who we share it with", ul: [
      "The other party of a trip: name and phone are visible only after both sides confirm, and stay anonymous in the history.",
      "Technical providers acting on our behalf: hosting and database (Supabase, Vercel), e-mail and SMS delivery (Resend, Twilio).",
      "Authorities, only where the law requires it.",
    ] },
    { h: "5. Retention", p: [
      "Your data is kept while your account exists. When you delete your account, your personal information is erased or anonymised immediately; the other party's trip history remains, without your identity. Some accounting data (commissions) may be kept for the period required by law.",
    ] },
    { h: "6. Security", p: ["Traffic is encrypted (HTTPS), passwords are encrypted, data access is restricted by account and role, and carriers' documents are visible only to the verification team."] },
    { h: "7. Your rights", ul: [
      "Access and correct your data in “My account”.",
      "Delete your account at any time: “My account” → “Delete my account”, or follow the “Delete my account” page.",
      "Withdraw location permission in your phone settings.",
      "Object to processing or ask a question: contact us below.",
    ] },
    { h: "8. Children", p: ["The app is for people aged 19 and over. We do not knowingly collect data about minors."] },
    { h: "9. Changes and contact", p: ["We may update this policy; the date at the top then changes. For any question about your data, contact support below."] },
  ],
};

const ar: LegalDoc = {
  title: "سياسة الخصوصية",
  updated: "آخر تحديث: 9 ديسمبر 2026",
  intro: "فليكسي وصّالي («نحن») تطبيق جزائري يربط الزبائن أصحاب البضائع بناقلين مستقلين. توضح هذه الصفحة البيانات التي نجمعها ولماذا وكيف تتحكم بها (القانون الجزائري رقم 18-07 لحماية المعطيات الشخصية).",
  sections: [
    { h: "1. البيانات التي نجمعها", ul: [
      "الحساب: الاسم واللقب وتاريخ الميلاد (19 سنة فما فوق) ورقم الهاتف والبريد الإلكتروني وكلمة المرور (لا تُقرأ أبدا: فهي مشفّرة).",
      "الناقلون: نوع المركبة ولوحة الترقيم ورخصة السياقة والبطاقة الرمادية والتأمين والمراقبة التقنية والسجل التجاري / الرقم الجبائي وصورة المركبة وصورة شخصية، للتحقق من الهوية والمطابقة قبل القبول.",
      "الموقع (GPS): الموقع الدقيق للهاتف. للناقلين: لاستقبال طلبات منطقتهم وتتبع التسليم. للزبائن: فقط إذا ضغطتم «استعمل موقعي» لملء عنوان.",
      "الطلبات: المسارات والعناوين ووصف البضاعة وصورها والأسعار والعروض والتقييمات والتبليغات.",
      "الرسائل بين الزبون والناقل أثناء الرحلة وجهات الاتصال الإضافية التي تضيفونها.",
      "بيانات تقنية: عنوان IP ومعلومات الجهاز، للأمن ومكافحة الاحتيال.",
    ] },
    { h: "2. لماذا نستعملها", ul: [
      "لإنشاء حسابكم وتسجيل دخولكم والتحقق من الناقلين.",
      "للربط بين الزبائن والناقلين وعرض العروض وتأكيد الرحلات ومتابعتها.",
      "لإرسال الإشعارات (طلبات جديدة وعروض وتذكيرات) عبر التطبيق أو البريد أو الرسائل القصيرة.",
      "لحساب العمولات ومعالجة النزاعات والإلغاءات وحماية المنصة.",
    ], p: ["لا نبيع بياناتكم ولا نعرض أي إعلانات."] },
    { h: "3. الموقع: ماذا يحدث بالضبط", p: [
      "يستعمل التطبيق الموقع فقط عندما يكون مفتوحا على الشاشة (وليس في الخلفية أبدا). بالنسبة للناقل، يُستعمل الموقع الحديث لعرض طلبات منطقته ولمتابعة رحلة جارية. يمكنكم رفض الإذن من إعدادات الهاتف، وعندها لن تتوفر بعض الخصائص (المزايدة وقبول رحلة).",
    ] },
    { h: "4. مع من نشاركها", ul: [
      "الطرف الآخر في الرحلة: لا يظهر الاسم والهاتف إلا بعد تأكيد الطرفين، ويبقيان مجهولين في السجل.",
      "مزودو الخدمات التقنية الذين يعملون لحسابنا: الاستضافة وقاعدة البيانات (Supabase وVercel) وإرسال البريد والرسائل القصيرة (Resend وTwilio).",
      "السلطات، فقط إذا اشترط القانون ذلك.",
    ] },
    { h: "5. مدة الاحتفاظ", p: [
      "نحتفظ ببياناتكم ما دام حسابكم قائما. عند حذف الحساب تُمحى معلوماتكم الشخصية أو تُجعل مجهولة فورا، ويبقى سجل رحلات الطرف الآخر بدون هويتكم. قد نحتفظ ببعض البيانات المحاسبية (العمولات) للمدة التي يفرضها القانون.",
    ] },
    { h: "6. الأمان", p: ["التبادلات مشفّرة (HTTPS) وكلمات المرور مشفّرة والوصول إلى البيانات محدود حسب الحساب والدور، ووثائق الناقلين لا يراها إلا فريق التحقق."] },
    { h: "7. حقوقكم", ul: [
      "الاطلاع على بياناتكم وتصحيحها في «حسابي».",
      "حذف حسابكم في أي وقت: «حسابي» ← «حذف حسابي»، أو عبر صفحة «حذف الحساب».",
      "سحب إذن الموقع من إعدادات الهاتف.",
      "الاعتراض على معالجة أو طرح سؤال: اتصلوا بنا أدناه.",
    ] },
    { h: "8. القاصرون", p: ["التطبيق مخصص لمن بلغ 19 سنة فما فوق. لا نجمع عمدا بيانات عن القاصرين."] },
    { h: "9. التعديلات والاتصال", p: ["قد نحدّث هذه السياسة وسيتغير التاريخ أعلى الصفحة. لأي سؤال عن بياناتكم اتصلوا بالدعم أدناه."] },
  ],
};

export default function Privacy() { return <LegalPage docs={{ fr, en, ar }} />; }
