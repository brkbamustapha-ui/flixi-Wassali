"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Field } from "@/components/ui";
import { WILAYAS } from "@/lib/wilayas";
import { useSession } from "@/components/Session";
import { Empty, Spinner } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { ORDER_STATUS, VEHICLE_TYPES, da, departDate } from "@/lib/format";
import { ORDER_COLS, type Order } from "@/lib/supabase";
import { useI18n } from "@/lib/i18n";

type BidLite = { order_id: string; price: number; status: string };

export default function ClientHome() {
  const { sb, profile } = useSession();
  const { t, w, date } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [bids, setBids] = useState<BidLite[]>([]);
  const router = useRouter();
  const [sFrom, setSFrom] = useState("");
  const [sTo, setSTo] = useState("");
  const [sVeh, setSVeh] = useState("");
  const [sErr, setSErr] = useState("");
  function search(e: React.FormEvent) {
    e.preventDefault();
    if (!sFrom || !sTo) { setSErr(t("Choisissez la wilaya de départ et la wilaya d'arrivée.")); return; }
    router.push(`/client/search?from=${encodeURIComponent(sFrom)}&to=${encodeURIComponent(sTo)}${sVeh ? `&vehicle=${encodeURIComponent(sVeh)}` : ""}`);
  }

  useEffect(() => {
    let alive = true;
    async function load() {
      await sb.rpc("flixi_settle_all");
      const { data } = await sb.from("flixi_orders").select(ORDER_COLS).eq("client_id", profile.id).is("deleted_at", null).order("created_at", { ascending: false });
      const { data: b } = await sb.from("flixi_bids").select("order_id,price,status").neq("status", "rejected");
      if (!alive) return;
      setOrders((data as unknown as Order[]) ?? []);
      setBids((b as BidLite[]) ?? []);
    }
    load();
    window.addEventListener("flixi:refresh", load);
    document.addEventListener("visibilitychange", load);
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 5000);
    return () => { alive = false; clearInterval(t); window.removeEventListener("flixi:refresh", load); document.removeEventListener("visibilitychange", load); };
  }, [sb, profile.id]);

  if (!orders) return <Spinner />;
  const stats = {
    open: orders.filter((o) => o.status === "open").length,
    active: orders.filter((o) => ["matched", "in_transit"].includes(o.status)).length,
    done: orders.filter((o) => o.status === "delivered").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-center pt-2"><Logo size={56} /></div>
      <form onSubmit={search} className="card mx-auto max-w-2xl space-y-4 p-5 sm:p-6">
        <div>
          <p className="text-sm font-bold text-slate-500">{t("Bonjour {name}", { name: profile.first_name })} 👋</p>
          <h1 className="text-2xl font-extrabold">{t("Où voulez-vous envoyer votre marchandise ?")}</h1>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={"📍 " + t("Départ")} name="sFrom"><select className="select" value={sFrom} onChange={(e) => { setSFrom(e.target.value); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
          <Field label={"🏁 " + t("Arrivée")} name="sTo"><select className="select" value={sTo} onChange={(e) => { setSTo(e.target.value); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
        </div>
        <Field label={"🚚 " + t("Type de véhicule") + " (" + t("optionnel") + ")"}>
          <select className="select" value={sVeh} onChange={(e) => setSVeh(e.target.value)}><option value="">{t("Tout type de véhicule")}</option>{VEHICLE_TYPES.map((v) => <option key={v} value={v}>{t(v)}</option>)}</select>
        </Field>
        {sErr && <p className="text-sm font-bold text-rose-600">{sErr}</p>}
        <button type="submit" className="btn btn-primary w-full !py-3.5 text-base">🔎 {t("Rechercher un transporteur")}</button>
      </form>
      <div className="grid grid-cols-3 gap-3">
        {[[t("En attente d'offres"), stats.open], [t("En cours"), stats.active], [t("Livrées"), stats.done]].map(([k, v]) => (
          <div key={k} className="card p-4 text-center"><p className="grad-text text-3xl font-extrabold">{v}</p><p className="text-xs font-bold text-slate-500">{k}</p></div>
        ))}
      </div>
      <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">{t("Mes commandes")}</h2><Link href="/client/history" className="text-sm font-bold text-brand-pink">🕘 {t("Historique")} →</Link></div>
      {orders.length === 0 ? (
        <Empty icon="📦" title={t("Aucune commande pour le moment")} text={t("Publiez votre première marchandise pour recevoir des offres.")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.filter((o) => ["open", "matched", "in_transit"].includes(o.status)).map((o) => {
            const ob = bids.filter((b) => b.order_id === o.id);
            const best = ob.length ? Math.min(...ob.map((b) => b.price)) : null;
            const st = ORDER_STATUS[o.status];
            return (
              <Link key={o.id} href={`/client/orders/${o.id}`} className="card p-5 transition hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-brand-pink">{o.ref}</p>
                    <p className="font-extrabold">{t(o.goods_type)}</p>
                    <p className="text-xs text-slate-500">{date(o.created_at)}</p>
                  </div>
                  <span className={`badge ${st.tone}`}>{t(st.label)}</span>
                </div>
                <p className="mt-3 text-lg font-extrabold">{w(o.from_wilaya)} <span className="grad-text rtl:rotate-180 inline-block">→</span> {w(o.to_wilaya)}</p>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="font-bold">{o.final_price ? t("Prix convenu : {p}", { p: da(o.final_price) }) : t("Votre prix : {p}", { p: da(o.client_price) })}</span>
                  {o.status === "open" && <span className="badge bg-violet-100 text-violet-700">{t(ob.length > 1 ? "{n} offres" : "{n} offre", { n: ob.length })}{best ? ` · ${t("dès {p}", { p: da(best) })}` : ""}</span>}
                </div>
                <div className="mt-2 text-xs font-bold">
                  {o.status === "open" && o.phase === "bidding" && <span className="text-emerald-800">🔓 {t("Enchère ouverte")}{o.depart_date ? <> · {t("Départ dans")} <Countdown to={departDate(o.depart_date, o.depart_time ?? "00:00")} className="text-brand-pink" /></> : null}</span>}
                  {o.status === "open" && o.phase === "awaiting_client" && <span className="text-brand-pink">🏆 {t("Offre gagnante à confirmer")}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {orders.some((o) => o.status === "expired") && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">⏰ {t("Annonces terminées")}</h2>
          <p className="text-sm text-slate-500">{t("Ces annonces ont expiré sans transporteur retenu : renouvelez-les ou supprimez-les.")}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {orders.filter((o) => o.status === "expired").map((o) => (
              <div key={o.id} className="card space-y-2 p-4 text-sm">
                <p className="text-xs font-extrabold text-brand-pink">{o.ref}</p>
                <p className="font-extrabold">{w(o.from_wilaya)} → {w(o.to_wilaya)} · {da(o.client_price)}</p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/client/new?renew=${o.id}`} className="btn btn-primary !px-3 !py-1.5 text-xs">🔁 {t("Renouveler l'annonce")}</Link>
                  <button onClick={async () => { if (!confirm(t("Supprimer cette annonce ? Elle disparaîtra de votre liste."))) return; await sb.rpc("flixi_delete_order", { p_order: o.id }); location.reload(); }} className="btn btn-danger !px-3 !py-1.5 text-xs">🗑 {t("Supprimer")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
