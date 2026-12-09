"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useInstalled } from "@/lib/installed";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Enregistre le service worker et propose « Installer l'application » (Android, PC) ou l'astuce « Ajouter à l'écran d'accueil » (iPhone). */
export default function InstallApp({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(false);
  const inApp = useInstalled();

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) { setInstalled(true); return; }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (inApp !== false || installed || (!evt && !ios)) return null;
  return (
    <>
      <button type="button" className={`btn btn-ghost !px-3 !py-1.5 text-xs sm:text-sm ${className}`}
        onClick={async () => { if (evt) { await evt.prompt(); await evt.userChoice.catch(() => null); setEvt(null); } else setHelp(true); }}>
        ⬇ {t("Installer l'application")}
      </button>
      {help && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => setHelp(false)}>
          <div className="card max-w-sm space-y-2 p-5 text-sm" onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-extrabold">{t("Installer sur iPhone")}</p>
            <p>1️⃣ {t("Touchez le bouton Partager de Safari (le carré avec la flèche).")}</p>
            <p>2️⃣ {t("Choisissez « Sur l'écran d'accueil ».")}</p>
            <button className="btn btn-primary w-full" onClick={() => setHelp(false)}>OK</button>
          </div>
        </div>
      )}
    </>
  );
}
