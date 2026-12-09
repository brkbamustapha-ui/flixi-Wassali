"use client";
import { useEffect, useState } from "react";

/** Vrai quand le site tourne comme application installée : PWA (écran d'accueil / fenêtre dédiée) ou APK Android (« FlixiWassaliApp »).
 *  `null` tant que la vérification n'est pas faite (on n'affiche alors rien, pour éviter un clignotement). */
export function useInstalled(): boolean | null {
  const [v, setV] = useState<boolean | null>(null);
  useEffect(() => {
    let r = false;
    try {
      const mq = (q: string) => matchMedia(q).matches;
      r = mq("(display-mode: standalone)") || mq("(display-mode: minimal-ui)") || mq("(display-mode: fullscreen)") || mq("(display-mode: window-controls-overlay)")
        || (navigator as unknown as { standalone?: boolean }).standalone === true
        || /FlixiWassaliApp/i.test(navigator.userAgent)
        || document.referrer.startsWith("android-app://");
    } catch { /* ignoré */ }
    setV(r);
  }, []);
  return v;
}
