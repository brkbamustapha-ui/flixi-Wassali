"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/Session";
import { Alert } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

/** Suppression du compte par l'utilisateur (exigée par Google Play) : données effacées / anonymisées, connexion impossible ensuite. */
export default function DeleteAccount() {
  const { sb } = useSession();
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function run() {
    setErr(""); setBusy(true);
    const { error } = await sb.rpc("flixi_delete_my_account");
    if (error) { setBusy(false); return setErr(t(error.message)); }
    await sb.auth.signOut().catch(() => null);
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignoré */ }
    router.replace("/");
  }

  return (
    <div className="card space-y-3 border-rose-200 p-6">
      <h2 className="text-lg font-extrabold text-rose-700">🗑 {t("Supprimer mon compte")}</h2>
      <p className="text-sm text-slate-600">{t("Vos données personnelles sont effacées et vous ne pourrez plus vous connecter. Cette action est définitive.")}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-danger w-full">{t("Supprimer mon compte")}</button>
      ) : (
        <div className="space-y-2" data-field="deleteWord">
          <label className="label">{t("Pour confirmer, tapez SUPPRIMER")}</label>
          <input className="input" value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="characters" dir="ltr" />
          {err && <Alert>{err}</Alert>}
          <div className="flex gap-2">
            <button type="button" disabled={busy || word.trim().toUpperCase() !== "SUPPRIMER"} onClick={run} className="btn btn-danger flex-1">{t("Supprimer définitivement")}</button>
            <button type="button" onClick={() => { setOpen(false); setWord(""); setErr(""); }} className="btn btn-ghost">{t("Annuler")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
