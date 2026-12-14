"use client";
import BirthDateField, { isAdult, readBirth } from "@/components/BirthDateField";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { validPhoneDZ } from "@/lib/format";
import { Alert, Field, Spinner } from "./ui";
import { useAutoEnter } from "@/lib/useAutoEnter";
import { Logo } from "./Logo";
import { useI18n } from "@/lib/i18n";
import LangSwitch from "./LangSwitch";
import ThemeSwitch from "./ThemeSwitch";

type AppBridge = { openExternal?: (url: string) => void };
const appBridge = () => (typeof window === "undefined" ? undefined : (window as unknown as { FlixiApp?: AppBridge }).FlixiApp);

/** Connexion / inscription avec Google. Dans l'application Android, Google interdit les fenêtres intégrées : la connexion se fait dans le
 *  navigateur du téléphone, puis le lien de retour rouvre l'application déjà connectée. */
export function GoogleButton({ role }: { role: "client" | "driver" }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true); setMsg("");
    try { localStorage.setItem("flixi_role", role); } catch { /* ignoré */ }
    const external = !!appBridge()?.openExternal;
    const { data, error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback`, skipBrowserRedirect: external } });
    if (error) { setBusy(false); return setMsg(error.message); }
    if (external && data?.url) {
      appBridge()!.openExternal!(data.url);
      setMsg(t("Terminez la connexion Google dans le navigateur : vous reviendrez ici automatiquement."));
      setTimeout(() => setBusy(false), 4000);
    }
  }
  return (
    <div className="space-y-2">
      <button type="button" onClick={go} disabled={busy} className="btn btn-ghost w-full">
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        {t("Continuer avec Google")}
      </button>
      {msg && <p className="text-center text-xs font-semibold text-slate-600">{msg}</p>}
    </div>
  );
}

export default function AuthForm({ role }: { role: "client" | "driver" }) {
  const router = useRouter();
  const { t } = useI18n();
  const checking = useAutoEnter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [verify, setVerify] = useState<{ email: string; password: string } | null>(null);
  const [forgot, setForgot] = useState(false);
  const isDriver = role === "driver";

  async function resend() {
    setErr(""); setBusy(true);
    const { error } = await supabase().auth.resend({ type: "signup", email: pendingEmail, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    setBusy(false);
    if (error) return setErr(error.status === 429 ? t("Trop d'inscriptions en peu de temps. Réessayez dans une heure ou contactez le support.") : error.message);
    setInfo(t("Email de confirmation renvoyé."));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErr(""); setInfo(""); setPendingEmail("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    const sb = supabase();
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          if (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)) {
            setVerify({ email, password });
            return;
          }
          if (error.status === 429) throw new Error(t("Trop de tentatives. Patientez quelques minutes puis réessayez."));
          throw new Error(t("Email ou mot de passe incorrect."));
        }
        return router.replace(`/${role}`);
      }
      const first = String(f.get("first_name")).trim(), last = String(f.get("last_name")).trim(), phone = String(f.get("phone")).trim();
      if (!validPhoneDZ(phone)) throw new Error(t("Numéro de téléphone algérien invalide (ex : 0555 12 34 56)."));
      const birth = readBirth(f);
      if (!birth) throw new Error(t("Date de naissance invalide."));
      if (!isAdult(birth)) throw new Error(t("Vous devez avoir au moins 19 ans pour créer un compte."));
      if (password.length < 8) throw new Error(t("Le mot de passe doit contenir au moins 8 caractères."));
      if (!f.get("terms")) throw new Error(t("Vous devez accepter les conditions d'utilisation."));
      const { data, error } = await sb.auth.signUp({
        email, password,
        options: { data: { flixi_role: role, first_name: first, last_name: last, phone, birth_date: birth }, emailRedirectTo: `${location.origin}/auth/callback` },
      });
      if (error) {
        if (/19 ans/.test(error.message) || /Database error saving new user/i.test(error.message)) throw new Error(t("Vous devez avoir au moins 19 ans pour créer un compte."));
        if (error.status === 429 || error.code === "over_email_send_rate_limit") throw new Error(t("Trop d'inscriptions en peu de temps. Réessayez dans une heure ou contactez le support."));
        throw new Error(error.message.includes("registered") ? t("Cet email a déjà un compte. Connectez-vous.") : error.message);
      }
      if (data.user && data.user.identities?.length === 0) throw new Error(t("Cet email a déjà un compte. Connectez-vous."));
      if (data.session) return router.replace(`/${role}`);
      setVerify({ email, password });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <div className="grad-soft min-h-screen pt-40"><Spinner /></div>;
  if (verify) return <VerifyEmail role={role} email={verify.email} password={verify.password} onBack={() => setVerify(null)} />;
  return (
    <div className="grad-soft flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-2 flex justify-end gap-2"><ThemeSwitch /><LangSwitch /></div>
        <Link href="/" className="mb-6 flex justify-center"><Logo size={46} /></Link>
        <div className="card p-6 sm:p-8">
          <div className={`mb-5 rounded-2xl p-4 text-white ${isDriver ? "bg-gradient-to-r from-violet-600 to-fuchsia-500" : "grad-bg"}`}>
            <p className="text-xs font-bold uppercase tracking-widest opacity-90">{isDriver ? t("Espace transporteur") : t("Espace client")}</p>
            <p className="text-lg font-extrabold">{isDriver ? t("Transportez et gagnez, partout en Algérie 🚚") : t("Expédiez vos marchandises partout en Algérie 📦")}</p>
          </div>
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-violet-50 p-1 text-sm font-bold">
            {(["signup", "login"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setErr(""); }}
                className={`rounded-lg py-2 transition ${mode === m ? "bg-white shadow text-brand-pink" : "text-slate-500"}`}>
                {m === "signup" ? t("Créer un compte") : t("Se connecter")}
              </button>
            ))}
          </div>
          {forgot ? <ForgotForm onBack={() => setForgot(false)} /> : (
          <div className="space-y-4">
            <GoogleButton role={role} />
            <div className="flex items-center gap-3 text-xs font-bold text-slate-400"><span className="h-px flex-1 bg-slate-200" />{t("OU")}<span className="h-px flex-1 bg-slate-200" /></div>
            <form onSubmit={submit} className="space-y-3.5">
              {mode === "signup" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label={t("Prénom")}><input name="first_name" required className="input" autoComplete="given-name" /></Field>
                    <Field label={t("Nom")}><input name="last_name" required className="input" autoComplete="family-name" /></Field>
                  </div>
                  <Field label={t("Numéro de téléphone")}><input name="phone" required type="tel" dir="ltr" placeholder="0555 12 34 56" className="input text-start" autoComplete="tel" /></Field>
                  <BirthDateField />
                </>
              )}
              <Field label={t("Email")}><input name="email" required type="email" dir="ltr" className="input text-start" autoComplete="email" /></Field>
              <Field label={t("Mot de passe")}>
                <div className="relative">
                  <input name="password" required type={showPw ? "text" : "password"} minLength={8} dir="ltr" className="input text-start !pe-12" autoComplete={mode === "login" ? "current-password" : "new-password"} />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={t("Afficher le mot de passe")} className="absolute inset-y-0 end-3 text-lg">{showPw ? "🙈" : "👁"}</button>
                </div>
              </Field>
              {mode === "login" && (
                <button type="button" onClick={() => { setForgot(true); setErr(""); setInfo(""); }} className="text-sm font-bold text-brand-pink hover:underline">{t("Mot de passe oublié ?")}</button>
              )}
              {mode === "signup" && (
                <label className="flex items-start gap-2 text-sm">
                  <input name="terms" type="checkbox" className="mt-1 h-4 w-4 accent-pink-600" />
                  <span>{t("J'accepte les")} <Link href="/conditions" target="_blank" className="font-bold text-brand-pink underline">{t("conditions d'utilisation")}</Link>.</span>
                </label>
              )}
              {err && <Alert>{err}</Alert>}
              {info && <Alert kind="ok">{info}</Alert>}
              {pendingEmail && (
                <button type="button" disabled={busy} onClick={resend} className="btn btn-ghost w-full text-sm">✉ {t("Renvoyer l'email de confirmation")}</button>
              )}
              <button disabled={busy} className="btn btn-primary w-full">{busy ? t("Veuillez patienter…") : mode === "signup" ? (isDriver ? t("Continuer vers mon dossier") : t("Créer mon compte")) : t("Connexion")}</button>
            </form>
          </div>
          )}
        </div>
        <p className="mt-5 text-center text-sm text-slate-500">
          {isDriver ? t("Vous voulez expédier ?") : t("Vous êtes transporteur ?")}{" "}
          <Link href={isDriver ? "/client/login" : "/driver/login"} className="font-bold text-brand-pink">{isDriver ? t("Espace client") : t("Espace transporteur")}</Link>
        </p>
      </div>
    </div>
  );
}

/** Étape 1 : envoi du lien de réinitialisation par email */
function ForgotForm({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErr(""); setBusy(true);
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback` });
    setBusy(false);
    if (error) return setErr(error.status === 429 ? t("Trop de tentatives. Patientez quelques minutes puis réessayez.") : error.message);
    setSent(true);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{t("Mot de passe oublié ?")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("Entrez votre email : nous vous envoyons un lien pour choisir un nouveau mot de passe.")}</p>
      </div>
      <Field label={t("Email")}><input name="email" required type="email" dir="ltr" className="input text-start" autoComplete="email" /></Field>
      {err && <Alert>{err}</Alert>}
      {sent && <Alert kind="ok">{t("Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé. Vérifiez aussi vos spams.")}</Alert>}
      <button disabled={busy || sent} className="btn btn-primary w-full">{busy ? t("Veuillez patienter…") : t("Envoyer le lien")}</button>
      <button type="button" onClick={onBack} className="w-full text-center text-sm font-bold text-slate-500 hover:text-brand-pink">← {t("Retour à la connexion")}</button>
    </form>
  );
}

/** Vérification de l'e-mail : l'utilisateur ouvre le lien reçu, puis la connexion se fait toute seule (sans retaper le mot de passe). */
function VerifyEmail({ role, email, password, onBack }: { role: "client" | "driver"; email: string; password: string; onBack: () => void }) {
  const router = useRouter();
  const { t } = useI18n();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [cool, setCool] = useState(60);
  const [sending, setSending] = useState(false);
  const trying = useRef(false);

  useEffect(() => {
    let dead = false;
    async function attempt() {
      if (trying.current || dead) return;
      trying.current = true;
      const { error } = await supabase().auth.signInWithPassword({ email, password });
      trying.current = false;
      if (!error && !dead) router.replace(`/${role}`);
    }
    const i = setInterval(attempt, 15000);
    const vis = () => { if (document.visibilityState === "visible") attempt(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", vis);
    return () => { dead = true; clearInterval(i); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", vis); };
  }, [email, password, role, router]);

  useEffect(() => { if (cool <= 0) return; const i = setTimeout(() => setCool((c) => c - 1), 1000); return () => clearTimeout(i); }, [cool]);

  async function resend() {
    setErr(""); setMsg(""); setSending(true);
    const { error } = await supabase().auth.resend({ type: "signup", email, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    setSending(false);
    if (error) return setErr(error.status === 429 ? t("Trop d'inscriptions en peu de temps. Réessayez dans une heure ou contactez le support.") : error.message);
    setMsg(t("Email de confirmation renvoyé.")); setCool(60);
  }

  return (
    <div className="grad-soft flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Link href="/" className="flex justify-center"><Logo size={46} /></Link>
        <div className="card space-y-4 p-6 text-center sm:p-8">
          <div className="text-6xl">✉️</div>
          <h1 className="text-2xl font-extrabold">{t("Vérifiez votre e-mail")}</h1>
          <p className="text-sm text-slate-600">{t("Nous avons envoyé un lien de confirmation à")} <b dir="ltr">{email}</b>. {t("Ouvrez-le (regardez aussi dans les spams) : vous serez connecté automatiquement.")}</p>
          <ol className="space-y-1 rounded-2xl bg-violet-50 p-3 text-start text-sm font-semibold">
            <li>1️⃣ {t("Ouvrez votre messagerie.")}</li>
            <li>2️⃣ {t("Touchez le lien « Confirmer mon e-mail ».")}</li>
            <li>3️⃣ {t("Revenez ici : la connexion est automatique.")}</li>
          </ol>
          <p className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500"><span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-brand-pink border-t-transparent" />{t("En attente de la confirmation…")}</p>
          {err && <Alert>{err}</Alert>}
          {msg && <Alert kind="ok">{msg}</Alert>}
          <button type="button" disabled={sending || cool > 0} onClick={resend} className="btn btn-ghost w-full text-sm">✉ {cool > 0 ? t("Renvoyer l'e-mail dans {s} s", { s: cool }) : t("Renvoyer l'email de confirmation")}</button>
          <button type="button" onClick={onBack} className="w-full text-center text-sm font-bold text-slate-500 hover:text-brand-pink">← {t("Changer d'adresse e-mail")}</button>
        </div>
      </div>
    </div>
  );
}
