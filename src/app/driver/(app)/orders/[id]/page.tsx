"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useSession } from "@/components/Session";
import { Alert, PriceBreakdown, Spinner } from "@/components/ui";
import { ORDER_STATUS, da, phoneDigits } from "@/lib/format";
import { ORDER_COLS, type Order } from "@/lib/supabase";
import OrderDetails from "@/components/OrderDetails";
import ArchivedBanner from "@/components/ArchivedBanner";
import CancelPanel, { ProofForm } from "@/components/CancelPanel";
import ChatHead, { ChatLauncher } from "@/components/OrderChat";
import ReportAbuse from "@/components/ReportAbuse";
import { pingNow } from "@/lib/location";
import RatePanel from "@/components/RatePanel";
import { findWilaya } from "@/lib/wilayas";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="h-[340px] animate-pulse rounded-2xl bg-violet-100" /> });
type Contacts = { client: { name: string; phone: string }; driver: { name: string; phone: string } };

export default function DriverOrder() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { sb } = useSession();
  const { t, w } = useI18n();
  const [order, setOrder] = useState<Order | null>(null);
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [geoErr, setGeoErr] = useState("");
  const [err, setErr] = useState("");
  const lastSent = useRef(0);
  const [mode, setMode] = useState<"" | "cancel" | "goods" | "noshow">("");
  const [problem, setProblem] = useState(false);
  const [reason, setReason] = useState("");
  const [proofs, setProofs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [cancels, setCancels] = useState(0);

  const load = useCallback(async () => {
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("id", id).maybeSingle();
    if (!o) return router.replace("/driver");
    setOrder(o as unknown as Order);
    const { data: c } = await sb.rpc("flixi_order_contacts", { p_order: id });
    setContacts(c as Contacts | null);
  }, [sb, id, router]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 4000);
  useEffect(() => { sb.rpc("flixi_my_cancel_count").then(({ data }) => typeof data === "number" && setCancels(data)); }, [sb, order?.status]);

  const tracking = order && ["matched", "in_transit"].includes(order.status);
  useEffect(() => {
    if (!tracking) return;
    if (!navigator.geolocation) return setGeoErr(t("Géolocalisation non disponible sur cet appareil."));
    const w = navigator.geolocation.watchPosition(
      (p) => {
        setGeoErr("");
        const c = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPos(c);
        if (Date.now() - lastSent.current > 8000) {
          lastSent.current = Date.now();
          sb.rpc("flixi_update_location", { p_order: id, p_lat: c.lat, p_lng: c.lng });
        }
      },
      () => setGeoErr(t("Localisation désactivée : activez-la, elle est obligatoire pour suivre la marchandise.")),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(w);
  }, [tracking, sb, id, t]);

  async function act(fn: string) {
    setErr("");
    // Démarrer la course exige une position fraîche ; confirmer la fin de la course ne doit jamais être bloqué par le GPS (essai sans condition).
    if (fn === "flixi_confirm_done") await pingNow(sb).catch(() => false);
    else if (!(await pingNow(sb))) return setErr(t("Position introuvable : activez la localisation de votre appareil puis réessayez."));
    const { error } = await sb.rpc(fn, { p_order: id });
    if (error) setErr(t(error.message));
    // Livraison confirmée : la course quitte la liste des trajets et passe dans le carnet de bord
    if (!error && fn === "flixi_confirm_done") { router.push("/driver/trips#carnet"); return; }
    load();
  }

  async function submitReason() {
    setErr(""); setBusy(true);
    const r = mode === "noshow"
      ? await sb.rpc("flixi_report_no_show", { p_order: id, p_reason: reason })
      : await sb.rpc("flixi_driver_cancel", { p_order: id, p_reason: reason, p_kind: mode === "goods" ? "goods_issue" : "normal", p_imgs: proofs });
    setBusy(false);
    if (r.error) return setErr(t(r.error.message));
    setMode(""); setReason(""); setProofs([]);
    load();
  }

  const markers = useMemo(() => {
    if (!order) return [];
    const m = [];
    { const a = order.from_lat != null ? { lat: order.from_lat, lng: order.from_lng! } : findWilaya(order.from_wilaya); if (a) m.push({ lat: a.lat, lng: a.lng, color: "#ff7a1a", emoji: "📍", label: t("Chargement : {w}", { w: w(order.from_wilaya) }) }); }
    { const z = order.to_lat != null ? { lat: order.to_lat, lng: order.to_lng! } : findWilaya(order.to_wilaya); if (z) m.push({ lat: z.lat, lng: z.lng, color: "#7b3ff2", emoji: "🏁", label: t("Livraison : {w}", { w: w(order.to_wilaya) }) }); }
    if (pos) m.push({ lat: pos.lat, lng: pos.lng, color: "#ff2e7e", emoji: "🚚", label: t("Ma position") });
    return m;
  }, [order, pos, t, w]);

  if (!order) return <Spinner />;
  const st = ORDER_STATUS[order.status];
  const price = order.final_price ?? order.client_price;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        <ArchivedBanner role="driver" status={order.status} />
        <div className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">{t(order.goods_type)}{order.weight_kg ? ` · ${order.weight_kg} kg` : ""}</p>
              <p className="text-xs font-extrabold text-brand-pink">{order.ref}</p>
              <h1 className="mt-1 text-2xl font-extrabold">{w(order.from_wilaya)} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(order.to_wilaya)}</h1>
              <p className="mt-1 text-sm text-slate-500">{order.from_address || "—"} → {order.to_address || "—"}</p>
              {order.description && <p className="mt-2 text-sm">{order.description}</p>}
              {order.urgent && <span className="badge mt-2 bg-rose-100 text-rose-700">⚡ {t("URGENT")}</span>}
            </div>
            <span className={`badge ${st.tone}`}>{t(st.label)}</span>
          </div>
          <OrderDetails order={order} sb={sb} maps />
        </div>
        <div className="card space-y-4 p-5 sm:p-6">
          <PriceBreakdown price={price} role="driver" />
          {contacts && (
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase text-emerald-700">{t("Client")}</p>
              <p className="mt-1 font-extrabold">{contacts.client.name}</p>
              <div className="mt-3 flex gap-2">
                <a href={`tel:${phoneDigits(contacts.client.phone)}`} className="btn btn-ok !py-1.5 text-sm">📞 <bdi dir="ltr">{contacts.client.phone}</bdi></a>
                <a href={`https://wa.me/${phoneDigits(contacts.client.phone).replace(/^0/, "213").replace("+", "")}`} target="_blank" className="btn btn-ghost !py-1.5 text-sm">WhatsApp</a>
              </div>
            </div>
          )}
          {err && <Alert>{err}</Alert>}
          {geoErr && <Alert>{geoErr}</Alert>}
          {order.status === "matched" && order.cancel_status !== "requested" && <button onClick={() => act("flixi_start_transit")} className="btn btn-primary w-full !py-3">🚚 {t("J'ai chargé la marchandise — démarrer la course")}</button>}
          {order.status === "in_transit" && order.cancel_status !== "requested" && (order.driver_done_at
            ? <Alert kind="info">⏳ {t("Vous avez confirmé la livraison. En attente de la confirmation du client pour terminer la course.")}</Alert>
            : <button onClick={() => act("flixi_confirm_done")} className="btn btn-ok w-full !py-3">✔ {t("Marchandise livrée — confirmer la fin de la course")}</button>)}
          {order.status === "in_transit" && order.client_done_at && !order.driver_done_at && <Alert kind="info">{t("Le client a déjà confirmé la réception : confirmez à votre tour pour terminer la course.")}</Alert>}
          {order.status === "delivered" && <Alert kind="ok">{t("Course terminée. Pensez à verser votre commission chaque samedi.")} {t("Les informations personnelles du client sont maintenant masquées ; tous les détails de la course restent affichés.")}</Alert>}
          {order.status === "cancelled" && <Alert>{t("Commande annulée par {who}. Motif : {r}", { who: order.cancel_by === "driver" ? t("le transporteur") : t("le client"), r: order.cancel_reason ?? "—" })}{order.cancel_fee ? <> {t("Frais d'annulation : {f}, à encaisser directement auprès du client.", { f: da(order.cancel_fee) })}</> : null}</Alert>}
          {order.status === "cancelled" && order.trip_id && (
            <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm">
              <p className="font-semibold text-slate-700">{t("L'annulation est terminée. Vous pouvez republier votre annonce de trajet ou la supprimer définitivement.")}</p>
              <Link href="/driver/trips" className="btn btn-primary mt-2 !py-2 text-sm">🔁 {t("Gérer mon annonce de trajet")}</Link>
            </div>
          )}

          <CancelPanel role="driver" order={order} sb={sb} onChanged={load} />

          {order.status === "matched" && order.cancel_status !== "requested" && !problem && (
            <button onClick={() => setProblem(true)} className="w-full text-center text-xs font-bold text-slate-500 underline">{t("Un problème avec cette course ?")}</button>
          )}
          {order.status === "matched" && order.cancel_status !== "requested" && problem && (
            <div className="space-y-2 rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-sm">
              <div className="flex items-center justify-between"><p className="font-extrabold">{t("Un problème avec cette course ?")}</p><button onClick={() => { setProblem(false); setMode(""); setReason(""); }} className="text-xs font-bold text-slate-500">✕</button></div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setMode("cancel")} className="btn btn-ghost !py-1.5 text-sm">{t("Annuler la course")}</button>
                <button onClick={() => setMode("goods")} className="btn btn-ghost !py-1.5 text-sm">⛔ {t("Marchandise interdite / dangereuse / non conforme")}</button>
                <button onClick={() => setMode("noshow")} className="btn btn-ghost !py-1.5 text-sm">🚫 {t("Le client n'a pas chargé la marchandise")}</button>
              </div>
              {mode && (
                <div className="rounded-xl bg-white p-3">
                  {mode === "cancel" && <Alert>⚠ {t("Règle : 3 annulations en moins d'une semaine entraînent un bannissement d'une semaine (avec votre adresse IP). Annulations cette semaine : {n}/3.", { n: cancels })}</Alert>}
                  <p className="font-bold">
                    {mode === "cancel" && t("Le motif est obligatoire. Le client et l'administration sont prévenus en même temps : si le client accepte, la course est annulée ; s'il refuse, l'administration tranche. Une annulation abusive entraîne un avertissement (bannissement au bout de 2).")}
                    {mode === "goods" && t("La course est annulée et signalée à l'équipe : indiquez ce qui est interdit, dangereux ou non conforme aux indications du client.")}
                    {mode === "noshow" && t("Signalez que le client ne charge pas : l'équipe vérifie, le client peut devoir 10 % du prix du transport et recevoir un avertissement (bannissement au bout de 2).")}
                  </p>
                  <div className="mt-2"><ProofForm message={reason} onMessage={setReason} photos={proofs} onPhotos={setProofs} label={t("Justification (obligatoire)")} onError={setErr} /></div>
                  <div className="mt-2 flex gap-2">
                    <button disabled={busy || reason.trim().length < 5} onClick={submitReason} className="btn btn-danger !py-1.5 text-sm">{t("Envoyer")}</button>
                    <button onClick={() => { setMode(""); setReason(""); }} className="btn btn-ghost !py-1.5 text-sm">{t("Annuler")}</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="space-y-5 lg:col-span-2 lg:sticky lg:top-24 lg:self-start">
        <div className="card space-y-3 p-4">
          <p className="font-extrabold">{t("Itinéraire")} {tracking && <span className="badge ms-2 bg-emerald-100 text-emerald-700">● {t("GPS actif")}</span>}</p>
          <MapView height={360} markers={markers} line={markers.filter((m) => m.emoji !== "🚚").map((m) => [m.lat, m.lng] as [number, number])} />
          {tracking && <p className="text-xs text-slate-500">{t("Gardez cette page ouverte et la localisation activée : le client suit votre position en direct.")}</p>}
        </div>
        {order.driver_id && <ReportAbuse sb={sb} orderId={id} />}
        {["matched", "in_transit"].includes(order.status) && <><ChatLauncher /><ChatHead sb={sb} orderId={id} open refLabel={order.ref} other="client" /></>}
        {order.status === "delivered" && <RatePanel sb={sb} orderId={id} who="driver" />}
      </div>
    </div>
  );
}
