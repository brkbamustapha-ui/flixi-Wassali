"use client";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

/** Met l'application à jour toute seule : quand une nouvelle version est en ligne, la page se recharge dès que c'est sans risque
 *  (aucune saisie en cours) ; sinon un bandeau propose d'actualiser. Aucune réinstallation n'est nécessaire. */
export default function UpdateWatcher() {
  const { t } = useI18n();
  const first = useRef<string | null>(null);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let dead = false;
    const typing = () => { const a = document.activeElement as HTMLElement | null; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };
    async function check() {
      try {
        const r = await fetch("/api/version", { cache: "no-store" });
        if (!r.ok || dead) return;
        const { v } = (await r.json()) as { v: string };
        if (first.current === null) { first.current = v; return; }
        if (v !== first.current) { if (!typing() && document.visibilityState === "visible") location.reload(); else setStale(true); }
      } catch { /* hors ligne : on réessaiera */ }
    }
    check();
    const i = setInterval(check, 3 * 60 * 1000);
    const vis = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", vis);
    return () => { dead = true; clearInterval(i); document.removeEventListener("visibilitychange", vis); };
  }, []);

  if (!stale) return null;
  return (
    <button type="button" onClick={() => location.reload()} className="fixed inset-x-3 bottom-20 z-[70] mx-auto max-w-sm rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm font-bold text-white shadow-xl md:bottom-6">
      🔄 {t("Nouvelle version disponible — toucher pour actualiser")}
    </button>
  );
}
