"use client";
import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useI18n } from "@/lib/i18n";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const DISMISS = "flixi_push_dismissed";

function toKey(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Notifications push : l'appareil est prévenu même quand l'application est fermée (Chrome / Edge / Safari installé). */
export default function PushSetup({ sb, role }: { sb: SupabaseClient; role: "client" | "driver" }) {
  const { t, lang } = useI18n();
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  const subscribe = useCallback(async () => {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(KEY) });
    const j = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    if (j.endpoint && j.keys?.p256dh && j.keys.auth) await sb.rpc("flixi_push_subscribe", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_lang: lang, p_role: role });
  }, [sb, lang, role]);

  useEffect(() => {
    if (!KEY || typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    setPerm(Notification.permission);
    let dismissed = false;
    try { dismissed = Date.now() - Number(localStorage.getItem(DISMISS) ?? 0) < 3 * 24 * 3600 * 1000; } catch { /* ignoré */ }
    setHidden(dismissed);
    if (Notification.permission === "granted") subscribe().catch(() => null); // réabonne silencieusement (langue, rôle, nouvel appareil)
  }, [subscribe]);

  async function enable() {
    setBusy(true);
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p === "granted") await subscribe();
    } catch { /* refusé ou indisponible */ }
    setBusy(false);
  }

  if (perm !== "default" || hidden) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3 text-sm font-semibold">
      <span className="text-2xl">🔔</span>
      <span className="min-w-0 flex-1">{t("Activez les notifications pour être prévenu des nouvelles demandes, offres et rappels, même quand l'application est fermée.")}</span>
      <button type="button" disabled={busy} onClick={enable} className="btn btn-primary !px-4 !py-2 text-sm">{t("Activer")}</button>
      <button type="button" onClick={() => { try { localStorage.setItem(DISMISS, String(Date.now())); } catch { /* ignoré */ } setHidden(true); }} className="text-xs font-bold text-slate-500">{t("Plus tard")}</button>
    </div>
  );
}
