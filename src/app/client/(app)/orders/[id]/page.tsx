"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useSession } from "@/components/Session";
import { Alert, PriceBreakdown, Spinner } from "@/components/ui";
import { AuctionBanner } from "@/components/Countdown";
import { ORDER_STATUS, da, phoneDigits, departDate, hoursUntil, CANCEL_FREE_HOURS } from "@/lib/format";
import { ORDER_COLS, type Order } from "@/lib/supabase";
import OrderDetails from "@/components/OrderDetails";
import ArchivedBanner from "@/components/ArchivedBanner";
import CancelPanel from "@/components/CancelPanel";
import BidChat, { useBidUnread } from "@/components/BidChat";
import ChatHead, { ChatLauncher } from "@/components/OrderChat";
import RatePanel, { Stars } from "@/components/RatePanel";
import { findWilaya } from "@/lib/wilayas";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="h-[340px] animate-pulse rounded-2xl bg-violet-100" /> });

type Bid = { id: string; price: number; note: string | null; status: string; alias: string; vehicle_type: string; wilaya: string | null; deliveries: number; rating: number; rating_count: number; loc_ok: boolean };
type Contacts = { client: { name: string; phone: string }; driver: { name: string; phone: string; vehicle_type: string; plate_number: string } };
type Loc = { lat: number; lng: number; updated_at: string } | null;

export default function ClientOrder() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { sb } = useSession();
  const { t, w, dateTime } = useI18n();
  const [order, setOrder] = useState<Order | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [loc, setLoc] = useState<Loc>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [online, setOnline] = useState<{ drivers: number } | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [chatBid, setChatBid] = useState<string | null>(null);
  const unread = useBidUnread(sb);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("id", id).maybeSingle();
    if (!o) return router.replace("/client");
    setOrder(o as unknown as Order);
    if (o.status === "open") {
      const { data } = await sb.rpc("flixi_order_bids", { p_order: id });
      setBids((data as Bid[]) ?? []);
    } else {
      const { data: c } = await sb.rpc("flixi_order_contacts", { p_order: id });
      setContacts(c as Contacts | null);
      if (["matched", "in_transit"].includes(o.status)) {
        const { data: l } = await sb.rpc("flixi_get_location", { p_order: id });
        setLoc(l as Loc);
      } else setLoc(null);
    }
  }, [sb, id, router]);

  useEffect(() => {
    const o = () => sb.rpc("flixi_online_counts").then(({ data }: { data: { drivers: number } | null }) => setOnline(data));
    o();
    const oi = setInterval(o, 30000);
    return () => clearInterval(oi);
  }, [sb]);

  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 4000);

  async function act(key: string, fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(key); setErr("");
    const { error } = await fn();
    if (error) setErr(t(error.message));
    await load();
    setBusy("");
  }

  const markers = useMemo(() => {
    if (!order) return [];
    const m = [];
    { const a = order.from_lat != null ? { lat: order.from_lat, lng: order.from_lng! } : findWilaya(order.from_wilaya); if (a) m.push({ lat: a.lat, lng: a.lng, color: "#ff7a1a", emoji: "📍", label: t("Départ : {w}", { w: w(order.from_wilaya) }) }); }
    { const z = order.to_lat != null ? { lat: order.to_lat, lng: order.to_lng! } : findWilaya(order.to_wilaya); if (z) m.push({ lat: z.lat, lng: z.lng, color: "#7b3fff", emoji: "🏁", label: t("Arrivée : {w}", { w: w(order.to_wilaya) }) }); }
    if (loc) m.push({ lat: loc.lat, lng: loc.lng, color: "#ff2e7e", emoji: "🚚", label: t("Votre marchandise") });
    return m;
  }, [order, loc, t, w]);

  if (!order) return <Spinner />;
  const st = ORDER_STATUS[order.status];
  const waiting = bids.find((b) => b.status === "client_accepted");
  const best = bids.length ? Math.min(...bids.map((b) => b.price)) : null;
  const winner = bids.find((b) => b.status === "won");

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        <ArchivedBanner role="client" status={order.status} />
        <div className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">{t(order.goods_type)}{order.weight_kg ? ` · ${order.weight_kg} kg` : ""}</p>
              <p className="text-xs font-extrabold text-brand-pink">{order.ref}</p>
              <h1 className="mt-1 text-2xl font-extrabold">{w(order.from_wilaya)} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(order.to_wilaya)}</h1>
              {(order.from_address || order.to_address) && <p className="mt-1 text-sm text-slate-500">{order.from_address || "—"} → {order.to_address || "—"}</p>}
              {order.description && <p className="mt-2 text-sm">{order.description}</p>}
              {order.urgent && <span className="badge mt-2 bg-rose-100 text-rose-700">⚡ {t("URGENT")}</span>}
            </div>
            <span className={`badge ${st.tone}`}>{t(st.label)}</span>
          </div>
          <p className="mt-4 text-sm font-bold">{t("Votre prix de départ : {p}", { p: da(order.client_price) })}</p>
          <OrderDetails order={order} sb={sb} />
          {order.status === "open" && bids.length === 0 && (
            <Link href={`/client/new?edit=${order.id}`} className="btn btn-ghost mt-3 w-full !py-2 text-sm">✏ {t("Modifier mon annonce")} <span className="text-xs font-semibold text-slate-500">({t("possible tant qu'aucune offre n'est reçue")})</span></Link>
          )}
        </div>

        {err && <Alert>{err}</Alert>}

        {order.status === "open" && (
          <div className="card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{t("Offres des transporteurs")} ({bids.length})</h2>
              <button onClick={() => act("cancel", () => sb.rpc("flixi_client_cancel", { p_order: id, p_reason: null }))} disabled={!!busy} className="btn btn-danger !py-1.5 text-sm">{t("Annuler la commande")}</button>
            </div>

            {order.phase === "bidding" && (
              <>
                <AuctionBanner depart={order.depart_date ? departDate(order.depart_date, order.depart_time ?? "00:00") : null} round={order.auction_round} who="client" />
                <p className="text-xs font-semibold text-slate-500">🏆 {t("Tous les transporteurs en ligne peuvent enchérir. Vous choisissez librement qui transporte votre marchandise (pas forcément le moins cher), à tout moment.")}</p>
              </>
            )}

            {order.phase === "awaiting_client" && winner && (
              <div className="rounded-2xl border-2 border-brand-pink bg-pink-50/50 p-4">
                <p className="text-sm font-extrabold text-brand-pink">🏆 {t("Enchère terminée — offre gagnante")}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold">🚚 {t("Transporteur")} {winner.alias} {winner.rating_count > 0 && <Stars value={winner.rating} />}</p>
                    <p className="text-xs text-slate-500">{t(winner.vehicle_type)}{winner.wilaya ? ` · ${w(winner.wilaya)}` : ""} · {t(winner.deliveries > 1 ? "{n} livraisons" : "{n} livraison", { n: winner.deliveries })}</p>
                  </div>
                  <div className="text-end"><p className="text-xl font-extrabold">{da(winner.price)}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={!!busy} onClick={async () => { await act("acc", () => sb.rpc("flixi_client_accept_bid", { p_bid: winner.id })); window.dispatchEvent(new Event("flixi:poll")); }} className="btn btn-primary !py-2 text-sm">✔ {t("Accepter cette offre")}</button>
                  <button disabled={!!busy} onClick={() => act("dec", () => sb.rpc("flixi_client_decline_bid", { p_bid: winner.id }))} className="btn btn-danger !py-2 text-sm">✖ {t("Refuser — relancer l'enchère")}</button>
                </div>
              </div>
            )}

            {bids.length === 0 ? (
              <p className="rounded-xl bg-violet-50 p-6 text-center text-sm text-slate-600">{t("Aucune offre pour l'instant. Les transporteurs vérifiés voient votre commande — revenez dans quelques minutes.")}</p>
            ) : (
              <div className="space-y-2">
                {bids.map((b) => (
                  <div key={b.id} className={`rounded-2xl border-2 p-3 ${b.status === "won" ? "border-brand-pink" : b.price === best ? "border-emerald-300 bg-emerald-50/50" : "border-violet-100"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-extrabold">🚚 {t("Transporteur")} {b.alias} {b.rating_count > 0 && <><Stars value={b.rating} /> <span className="text-xs font-bold text-slate-500">({b.rating_count})</span></>} {b.price === best && <span className="badge ms-1 bg-emerald-100 text-emerald-700">{t("Meilleur prix")}</span>}</p>
                        <p className="text-xs text-slate-500">{t(b.vehicle_type)}{b.wilaya ? ` · ${w(b.wilaya)}` : ""} · {t(b.deliveries > 1 ? "{n} livraisons" : "{n} livraison", { n: b.deliveries })}</p>
                        {b.note && <p className="mt-1 text-sm">« {b.note} »</p>}
                      </div>
                      <div className="text-end"><p className="text-lg font-extrabold">{da(b.price)}</p></div>
                    </div>
                    {order.phase !== "closed" && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button onClick={() => setChatBid(chatBid === b.id ? null : b.id)} className="btn btn-ghost relative !py-1.5 text-sm">💬 {t("Discuter du prix")}{unread[b.id] ? <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-extrabold text-white">{unread[b.id]}</span> : null}</button>
                        <button disabled={!!busy} onClick={async () => { if (!confirm(t("Valider ce prix ({p}) et choisir ce transporteur ? La course sera confirmée et vos coordonnées seront partagées.", { p: da(b.price) }))) return; await act("choose", () => sb.rpc("flixi_client_choose_bid", { p_bid: b.id })); window.dispatchEvent(new Event("flixi:poll")); }} className="btn btn-primary !py-1.5 text-sm">✔ {t("Valider ce prix et choisir")}</button>
                        {!b.loc_ok && <span className="text-xs font-semibold text-amber-700">📍 {t("Ce transporteur n'a pas partagé sa position récemment")}</span>}
                      </div>
                    )}
                    {chatBid === b.id && <div className="mt-3"><BidChat sb={sb} orderId={order.id} bidId={b.id} /></div>}
                  </div>
                ))}
              </div>
            )}

            {order.phase === "bidding" && (
              <div className="space-y-2">
                {online && <p className="text-xs font-bold text-emerald-700">🟢 {t("{n} transporteurs en ligne", { n: online.drivers })}</p>}
                {!confirmEnd ? (
                  <button disabled={!!busy || bids.length === 0} onClick={() => setConfirmEnd(true)} className="btn btn-primary w-full text-sm">🔨 {t("Terminer l'enchère")}</button>
                ) : (
                  <div className="rounded-xl border-2 border-brand-pink bg-pink-50/60 p-3 text-sm">
                    <p className="font-bold">{t("Terminer l'enchère maintenant ? L'offre la plus basse ({p}) gagnera.", { p: da(best ?? 0) })}</p>
                    <div className="mt-2 flex gap-2">
                      <button disabled={!!busy} onClick={async () => { await act("end", () => sb.rpc("flixi_order_end_auction", { p_order: id })); setConfirmEnd(false); window.dispatchEvent(new Event("flixi:poll")); }} className="btn btn-primary !py-1.5 text-sm">✔ {t("Oui, terminer")}</button>
                      <button onClick={() => setConfirmEnd(false)} className="btn btn-ghost !py-1.5 text-sm">{t("Annuler")}</button>
                    </div>
                  </div>
                )}
                {bids.length === 0 && <p className="text-xs text-slate-500">{t("Vous pourrez terminer l'enchère dès la première offre.")}</p>}
              </div>
            )}
          </div>
        )}

        {order.status === "cancelled" && order.cancel_reason && <Alert>{t("Commande annulée par {who}. Motif : {r}", { who: order.cancel_by === "driver" ? t("le transporteur") : t("le client"), r: order.cancel_reason })}{order.cancel_fee ? <> {t("Frais d'annulation : {f}, à régler directement au transporteur.", { f: da(order.cancel_fee) })}</> : null}</Alert>}
        {order.status === "cancelled" && !order.deleted_at && (
          <div className="card space-y-3 p-5">
            <p className="text-sm font-semibold text-slate-600">{t("L'annulation est terminée. Que voulez-vous faire de cette annonce ?")}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/client/new?republish=${order.id}`} className="btn btn-primary !py-2 text-sm">🔁 {t("Republier l'annonce")}</Link>
              <button disabled={!!busy} onClick={async () => { if (!confirm(t("Supprimer cette annonce définitivement ? Elle disparaîtra de votre liste."))) return; await act("del", () => sb.rpc("flixi_delete_order", { p_order: id })); router.push("/client"); }} className="btn btn-danger !py-2 text-sm">🗑 {t("Annuler définitivement l'annonce")}</button>
            </div>
          </div>
        )}
        {["matched", "in_transit", "delivered"].includes(order.status) && <><ChatLauncher /><ChatHead sb={sb} orderId={id} open={order.status !== "delivered"} refLabel={order.ref} other="driver" /></>}
        {order.status === "delivered" && <RatePanel sb={sb} orderId={id} who="client" />}
        {order.status === "expired" && (
          <div className="card space-y-3 p-5">
            <Alert>{t("Cette commande a expiré : aucune offre n'a été retenue avant la date de départ.")}</Alert>
            <p className="text-sm font-semibold text-slate-600">{t("Que voulez-vous faire de cette annonce ?")}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/client/new?renew=${order.id}`} className="btn btn-primary !py-2 text-sm">🔁 {t("Renouveler l'annonce")}</Link>
              <button disabled={!!busy} onClick={async () => { if (!confirm(t("Supprimer cette annonce ? Elle disparaîtra de votre liste."))) return; await act("del", () => sb.rpc("flixi_delete_order", { p_order: id })); router.push("/client"); }} className="btn btn-danger !py-2 text-sm">🗑 {t("Supprimer l'annonce")}</button>
            </div>
          </div>
        )}

        {order.final_price && (
          <div className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">{t("Commande conclue ✅")}</h2>
            {order.status === "in_transit" && (order.client_done_at
              ? <Alert kind="info">⏳ {t("Vous avez confirmé la réception. En attente de la confirmation du transporteur pour terminer la course.")}</Alert>
              : <div className="space-y-2">
                  {order.driver_done_at
                    ? <Alert kind="info">{t("Le transporteur indique avoir livré la marchandise.")}</Alert>
                    : <Alert kind="info">⏳ {t("En attente : le transporteur doit d'abord confirmer la livraison. Vous pourrez ensuite confirmer la réception.")}</Alert>}
                  <button disabled={!!busy || !order.driver_done_at} onClick={() => act("done", () => sb.rpc("flixi_confirm_done", { p_order: id }))} className="btn btn-ok w-full !py-3 disabled:opacity-50">✔ {t("Confirmer la réception — terminer la course")}</button>
                  <p className="text-xs text-slate-500">{t("La course n'est terminée que lorsque le client et le transporteur ont tous les deux confirmé.")}</p>
                </div>)}
            {order.status === "delivered" && <Alert kind="info">{t("Course terminée : les informations personnelles du transporteur sont maintenant masquées ; tous les détails de la course restent affichés.")}</Alert>}
            <PriceBreakdown price={order.final_price} role="client" />
            <CancelPanel role="client" order={order} sb={sb} onChanged={load} />
            {contacts && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-xs font-bold uppercase text-emerald-700">{t("Votre transporteur")}</p>
                  <p className="mt-1 font-extrabold">{contacts.driver.name}</p>
                  <p className="text-xs text-slate-600">{t(contacts.driver.vehicle_type)} · {t("Matricule")} <bdi dir="ltr">{contacts.driver.plate_number}</bdi></p>
                  <div className="mt-3 flex gap-2">
                    <a href={`tel:${phoneDigits(contacts.driver.phone)}`} className="btn btn-ok !py-1.5 text-sm">📞 <bdi dir="ltr">{contacts.driver.phone}</bdi></a>
                    <a href={`https://wa.me/${phoneDigits(contacts.driver.phone).replace(/^0/, "213").replace("+", "")}`} target="_blank" className="btn btn-ghost !py-1.5 text-sm">WhatsApp</a>
                  </div>
                </div>
                <div className="rounded-2xl bg-violet-50 p-4">
                  <p className="text-xs font-bold uppercase text-violet-700">{t("Vous")}</p>
                  <p className="mt-1 font-extrabold">{contacts.client.name}</p>
                  <p className="text-sm" dir="ltr">{contacts.client.phone}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card space-y-3 p-4 lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
        <p className="font-extrabold">{["matched", "in_transit"].includes(order.status) ? t("🚚 Suivi du transporteur en direct") : t("Itinéraire")}</p>
        <MapView height={420} markers={markers} line={markers.filter((m) => m.emoji !== "🚚").map((m) => [m.lat, m.lng] as [number, number])} focus={loc ? { lat: loc.lat, lng: loc.lng, zoom: 11, key: "driver-first" } : null} />
        {["matched", "in_transit"].includes(order.status) && loc && Date.now() - new Date(loc.updated_at).getTime() > 4 * 60 * 1000 && <Alert>⚠ {t("Aucune position reçue du transporteur depuis plusieurs minutes. La localisation est obligatoire : l'équipe est informée.")}</Alert>}
        {["matched", "in_transit"].includes(order.status) && (
          <p className="text-xs text-slate-500">{loc ? t("Dernière position du transporteur : {d}", { d: dateTime(loc.updated_at) }) : t("En attente de la position GPS du transporteur…")}</p>
        )}
      </div>
    </div>
  );
}

