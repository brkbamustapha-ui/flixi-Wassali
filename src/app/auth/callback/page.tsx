"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Spinner } from "@/components/ui";

const APP_ID = "dz.flixi.wassali";

export default function Callback() {
  const router = useRouter();
  const [handoff, setHandoff] = useState<string | null>(null);
  useEffect(() => {
    // Lien reçu dans le navigateur du téléphone alors que la connexion / l'inscription a été lancée dans l'application Android :
    // aucun « code-verifier » ici -> on renvoie le lien vers l'application, qui termine la connexion.
    const q = new URLSearchParams(location.search);
    const fromApp = /FlixiWassaliApp/i.test(navigator.userAgent);
    if (!fromApp && /Android/i.test(navigator.userAgent) && q.get("code") && !document.cookie.includes("code-verifier") && !(() => { try { return Object.keys(localStorage).some((k) => k.includes("code-verifier")); } catch { return false; } })()) {
      const url = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=${APP_ID};end`;
      setHandoff(url);
      setTimeout(() => { location.href = url; }, 400);
      return;
    }
    const sb = supabase();
    let done = false;
    let recovery = false;
    async function route() {
      if (done) return;
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      done = true;
      const { data: p } = await sb.from("flixi_profiles").select("role").eq("id", session.user.id).maybeSingle();
      router.replace(p ? `/${p.role}` : "/onboarding");
    }
    const { data: sub } = sb.auth.onAuthStateChange((event: string) => {
      if (event === "PASSWORD_RECOVERY") { recovery = true; done = true; router.replace("/auth/reset"); return; }
      // laisse le temps à l'évènement de récupération d'arriver après la connexion
      setTimeout(() => { if (!recovery) route(); }, 800);
    });
    setTimeout(() => { if (!recovery) route(); }, 800);
    const t = setTimeout(() => { if (!done) router.replace("/"); }, 8000);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, [router]);
  if (handoff) return (
    <div className="grad-soft flex min-h-screen items-center justify-center px-6 text-center">
      <div className="card max-w-sm space-y-4 p-6">
        <div className="text-5xl">✅</div>
        <p className="text-lg font-extrabold">Confirmation reçue · تم التأكيد</p>
        <p className="text-sm text-slate-600">Retour à l'application Flixi Wassali… / جاري العودة إلى التطبيق…</p>
        <a href={handoff} className="btn btn-primary w-full">Ouvrir Flixi Wassali · فتح التطبيق</a>
      </div>
    </div>
  );
  return <div className="grad-soft min-h-screen pt-32"><Spinner /></div>;
}
