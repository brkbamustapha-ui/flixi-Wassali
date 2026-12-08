# Flixi Wassali — application Android (APK)

Enveloppe Android (WebView) qui ouvre https://flixi-tawsil.vercel.app en plein écran, avec le GPS du téléphone.

Compiler : `ANDROID_HOME=<sdk> FLIXI_KEYSTORE=<fichier.jks> FLIXI_KEYSTORE_PASSWORD=<mot de passe> ./gradlew assembleRelease`
(SDK : platform 34, build-tools 34.0.0). Le résultat est `app/build/outputs/apk/release/app-release.apk`, copié dans `public/download/flixi-wassali.apk`.

La clé de signature (.jks) n'est PAS dans le dépôt : gardez-la précieusement, elle est nécessaire pour toute mise à jour.
