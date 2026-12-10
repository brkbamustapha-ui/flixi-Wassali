"use client";
import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Alert } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

/** Signalement d'un abus / contenu inapproprié (exigé par la politique « contenu généré par les utilisateurs » de Google Play). */
export default function ReportAbuse({ sb, orderId }: { sb: SupabaseClient; orderId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ k: "ok" | "err"; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true); setMsg(null);
    const { error } = await sb.rpc("flixi_report_abuse", { p_order: orderId, p_reason: reason });
    setBusy(false);
    if (error) return setMsg({ k: "err", t: t(error.message) });
    setMsg({ k: "ok", t: t("Merci, votre signalement a été transmis à l'équipe Flixi Wassali.") });
    setOpen(false); setReason("");
  }

  return (
    <div className="mt-4 text-center">
      {msg && <Alert kind={msg.k === "ok" ? "ok" : "error"}>{msg.t}</Alert>}
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-bold text-slate-500 underline">⚠ {t("Signaler un problème ou un abus")}</button>
      ) : (
        <div className="card mx-auto mt-2 max-w-md space-y-2 p-4 text-start" data-field="abuse">
          <label className="label">{t("Que s'est-il passé ?")}</label>
          <textarea className="textarea" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <button type="button" disabled={busy || reason.trim().length < 5} onClick={send} className="btn btn-danger flex-1 !py-2 text-sm">{t("Envoyer le signalement")}</button>
            <button type="button" onClick={() => { setOpen(false); setReason(""); }} className="btn btn-ghost !py-2 text-sm">{t("Annuler")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
