"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Field } from "@/components/ui";
import CommunePicker from "@/components/CommunePicker";
import { WILAYAS, findWilaya } from "@/lib/wilayas";
import { useSession } from "@/components/Session";
import { Alert, Empty, Spinner } from "@/components/ui";
import { ORDER_STATUS, da, commissionFor } from "@/lib/format";
import { ORDER_COLS, type Order } from "@/lib/supabase";
import { pingNow } from "@/lib/location";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

type WinTrip = { id: string; from_wilaya: string; to_wilaya: string; depart_date: string; depart_time: string; phase: string; winning_bid_id: string | null; bids: { id: string; price: number; status: string; goods_type: string; description: string | null; weight_kg: number | null }[] };
type WonBid = { id: string; price: number; order: Order };

export default function DriverHome() {
  const { sb, profile, driver } = useSession();
  const { t, w, date } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [decisions, setDecisions] = useState<WinTrip[]>([]);
  const [waiting, setWaiting] = useState<WonBid[]>([]);
  const [unpaid, setUnpaid] = useState(0);
  const [net, setNet] = useState(0);
  const [err, setErr] = useState("");
  const router = useRouter();
  const [sFrom, setSFrom] = useState("");
  const [sTo, setSTo] = useState("");
  const [sFromCom, setSFromCom] = useState("");
  const [sToCom, setSToCom] = useState("");
  const [sErr, setSErr] = useState("");
  function search(e: React.FormEvent) {
    e.preventDefault();
    if (!sFrom || !sTo) { setSErr(t("Choisissez la wilaya de départ et la wilaya d'arrivée.")); return; }
    const q = new URLSearchParams({ from: sFrom, to: sTo });
    if (sFromCom) q.set("fromCom", sFromCom);
    if (sToCom) q.set("toCom", sToCom);
    router.push(`/driver/search?${q.toString()}`);
  }

  const load = useCallback(async () => {
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("driver_id", profile.id).order("created_at", { ascending: false });
    await sb.rpc("flixi_settle_all");
    const { data: tr } = await sb.rpc("flixi_my_trips_overview");
    setDecisions(((tr as WinTrip[]) ?? []).filter((x) => x.phase === "awaiting_driver"));
    const { data: b } = await sb.from("flixi_bids").select("id,price,order_id").eq("status", "won");
    const ids = (b ?? []).map((x) => x.order_id);
    const { data: po } = ids.length ? await sb.from("flixi_orders").select(ORDER_COLS).in("id", ids).eq("status", "open") : { data: [] as Order[] };
    setWaiting((b ?? []).map((x) => ({ id: x.id, price: x.price, order: (po as unknown as Order[]).find((p) => p.id === x.order_id)! })).filter((x) => x.order));
    const { data: c } = await sb.from("flixi_commissions").select("amount").eq("status", "unpaid");
    const { data: em } = await sb.rpc("flixi_my_earnings");
    const key = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" }).slice(0, 7);
    setNet(((em as { month: string; net: number }[]) ?? []).find((r) => r.month === key)?.net ?? 0);
    setOrders((o as unknown as Order[]) ?? []);
    setUnpaid((c ?? []).reduce((s, x) => s + x.amount, 0));
  }, [sb, profile.id]);

  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 5000);

  async function answer(tripId: string, ok: boolean) {
    setErr("");
    if (ok && !(await pingNow(sb))) return setErr(t("Position introuvable : activez la localisation de votre appareil puis réessayez."));
    const { error } = await sb.rpc(ok ? "flixi_trip_accept_winner" : "flixi_trip_decline_winner", { p_trip: tripId });
    if (error) setErr(t(error.message));
    load();
  }

  if (!orders || !driver) return <Spinner />;
  const active = orders.filter((o) => ["matched", "in_transit"].includes(o.status) && !o.driver_done_at);
  const done = orders.filter((o) => o.status === "delivered");

  return (
    <div className="space-y-6">
      <div className="flex justify-center pt-2"><Logo size={56} /></div>
      {driver.approval === "pending" && <Alert kind="info">⏳ {t("Votre dossier est en cours de vérification par l'équipe Flixi Wassali. Vous pourrez proposer des prix dès son approbation.")}</Alert>}
      {driver.approval === "rejected" && <Alert>{t("Votre dossier a été refusé")}{driver.admin_note ? ` : ${driver.admin_note}` : "."} {t("Contactez le support.")}</Alert>}
      <form onSubmit={search} className="card mx-auto max-w-2xl space-y-4 p-5 sm:p-6">
        <div>
          <p className="text-sm font-bold text-slate-500">{t("Bonjour {name}", { name: profile.first_name })} 👋</p>
          <h1 className="text-2xl font-extrabold">{t("Où allez-vous ? Trouvez des marchandises à transporter.")}</h1>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-3">
            <Field label={"📍 " + t("Départ")}><select className="select" value={sFrom} onChange={(e) => { setSFrom(e.target.value); setSFromCom(""); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
            {findWilaya(sFrom) && <CommunePicker code={findWilaya(sFrom)!.code} value={sFromCom} onChange={setSFromCom} label={t("Commune de départ")} optional />}
          </div>
          <div className="space-y-3">
            <Field label={"🏁 " + t("Arrivée")}><select className="select" value={sTo} onChange={(e) => { setSTo(e.target.value); setSToCom(""); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
            {findWilaya(sTo) && <CommunePicker code={findWilaya(sTo)!.code} value={sToCom} onChange={setSToCom} label={t("Commune d'arrivée")} optional />}
          </div>
        </div>
        {sErr && <p className="text-sm font-bold text-rose-600">{sErr}</p>}
        <button type="submit" disabled={driver.approval !== "approved"} className="btn btn-primary w-full !py-3.5 text-base">🔎 {t("Rechercher")}</button>
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          <Link href="/driver/requests" className="text-brand-pink">📦 {t("Voir toutes les demandes")}</Link>
          <span className="text-slate-300">·</span>
          <Link href="/driver/trips" className="text-brand-pink">🗓 {t("Annoncer un trajet")}</Link>
        </div>
      </form>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[[t("Courses en cours"), active.length], [t("Livrées"), done.length], [t("Gains nets du mois"), da(net)], [t("Commissions à verser"), da(unpaid)]].map(([k, v]) => (
          <div key={String(k)} className="card p-4 text-center"><p className="grad-text text-2xl font-extrabold">{v}</p><p className="text-xs font-bold text-slate-500">{k}</p></div>
        ))}
      </div>

      {err && <Alert>{err}</Alert>}
      {decisions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-extrabold">🏆 {t("Enchères gagnées à confirmer")}</h2>
          {decisions.map((x) => {
            const win = x.bids.find((b) => b.id === x.winning_bid_id);
            if (!win) return null;
            return (
              <div key={x.id} className="card border-2 !border-brand-pink p-5">
                <p className="font-extrabold">{w(x.from_wilaya)} → {w(x.to_wilaya)} · 🗓 {t("{d} à {h}", { d: date(x.depart_date), h: x.depart_time.slice(0, 5) })}</p>
                <p className="mt-1 text-sm">{t("Un client a gagné l'enchère avec {p}. Acceptez pour conclure et afficher les numéros de téléphone ; si vous refusez, l'enchère recommence.", { p: da(win.price) })}</p>
                <p className="mt-1 text-xs text-slate-500">{t(win.goods_type)}{win.weight_kg ? ` · ${win.weight_kg} kg` : ""} — {t("Vous recevrez {a} net (commission de {c} à verser chaque samedi).", { a: da(win.price - commissionFor(win.price)), c: da(commissionFor(win.price)) })}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => answer(x.id, true)} className="btn btn-primary !py-2 text-sm">✔ {t("Confirmer")}</button>
                  <button onClick={() => answer(x.id, false)} className="btn btn-danger !py-2 text-sm">{t("Refuser")}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {waiting.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold">⏳ {t("Mes offres gagnantes — en attente du client")}</h2>
          {waiting.map((x) => (
            <div key={x.id} className="card flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <span className="font-extrabold">{t(x.order.goods_type)} · {w(x.order.from_wilaya)} → {w(x.order.to_wilaya)}</span>
              <span className="badge bg-amber-100 text-amber-800">{da(x.price)} · {t("en attente du client")}</span>
            </div>
          ))}
        </div>
      )}

      <h2 className="text-xl font-extrabold">{t("Mes courses")}</h2>
      {active.length === 0 ? <Empty icon="🚚" title={t("Aucune course en cours")} text={t("Proposez vos prix sur les demandes ouvertes.")} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {active.map((o) => (
            <Link key={o.id} href={`/driver/orders/${o.id}`} className="card p-5 transition hover:-translate-y-0.5">
              <div className="flex justify-between gap-2"><p className="font-extrabold">{t(o.goods_type)}</p><span className={`badge ${ORDER_STATUS[o.status].tone}`}>{t(ORDER_STATUS[o.status].label)}</span></div>
              <p className="mt-2 text-lg font-extrabold">{w(o.from_wilaya)} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(o.to_wilaya)}</p>
              {o.depart_date && <p className="mt-1 text-xs font-bold text-orange-700">📅 {t("Chargement : {d} à {h}", { d: date(o.depart_date), h: (o.depart_time ?? "").slice(0, 5) })}</p>}
              <p className="mt-2 text-sm font-bold">{t("À encaisser : {p}", { p: da(o.final_price ?? 0) })} <span className="font-normal text-slate-500">· {t("commission à verser : {c}", { c: da(o.commission) })} · {date(o.created_at)}</span></p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
