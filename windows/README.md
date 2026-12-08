# Installateur Windows

`installer.nsi` (NSIS) produit `Flixi-Wassali-Setup.exe` : installation sans droits administrateur, raccourcis Bureau + menu Démarrer
qui ouvrent https://flixi-tawsil.vercel.app en fenêtre d'application (Edge ou Chrome, `--app=`), et un désinstalleur.
Compiler (Linux) : `apt install nsis && cd windows && makensis installer.nsi`, puis copier l'exe dans `public/download/`.
