"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "@/components/Session";
import { Alert, Spinner } from "@/components/ui";
import OrderDetails from "@/components/OrderDetails";
import BidChat from "@/components/BidChat";
import { MIN_PRICE, da, vehicleOk, volumeM3, fmtVolume, commissionFor, commissionRate } from "@/lib/format";
import { pingNow } from "@/lib/location";
import { focusField } from "@/lib/formFocus";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { useI18n } from "@/lib/i18n";
import { ORDER_COLS, type Order } from "@/lib/supabase";

type Bid = { id: string; price: number; status: string };

function Tile({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-violet-50 p-3 text-center">
      <p className="text-2xl">{icon}</p>
      <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900">{value}</p>
    </div>
  );
}

/** Aperçu de ce que le transporteur touche : prix − commission. */
function Net({ value }: { value: string }) {
  const { t } = useI18n();
  const p = Number(value);
  if (!value || !Number.isFinite(p) || p < MIN_PRICE) return null;
  const c = commissionFor(p);
  return <p className="rounded-xl bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800">💰 {t("Prix {p} − commission {c} ({r} %) = vous recevrez {n}", { p: da(p), c: da(c), r: Math.round(commissionRate(p) * 100), n: da(p - c) })}</p>;
}

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { sb, profile, driver } = useSession();
  const { t, w, date } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [bid, setBid] = useState<Bid | null>(null);
  const [count, setCount] = useState(0);
  const [price, setPrice] = useState("");
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const approved = driver?.approval === "approved";

  const load = useCallback(async () => {
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("id", id).maybeSingle();
    const ord = (o as unknown as Order) ?? null;
    if (ord && ord.driver_id === profile.id) return router.replace(`/driver/orders/${id}`); // course confirmée avec moi
    setOrder(ord);
    const { data: b } = await sb.from("flixi_bids").select("id,price,status").eq("order_id", id).eq("driver_id", profile.id).maybeSingle();
    setBid((b as Bid) ?? null);
    const { data: s } = await sb.rpc("flixi_order_stats", { p_ids: [id] });
    setCount(((s as { count: number }[]) ?? [])[0]?.count ?? 0);
  }, [sb, id, profile.id, router]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 4000);

  if (order === undefined) return <Spinner />;
  if (!order || order.status !== "open") {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Alert kind="info">{t("Cette demande n'est plus disponible.")}</Alert>
        <Link href="/driver/requests" className="btn btn-primary w-full">← {t("Retour aux demandes")}</Link>
      </div>
    );
  }
  const o = order;
  const vol = fmtVolume(volumeM3(o.length_cm, o.width_cm, o.height_cm));
  const vehicleKo = !vehicleOk(driver?.vehicle_type, o.vehicle_wanted);
  const open = o.phase === "bidding" || o.phase === "awaiting_client";

  async function send(p: number) {
    setErr("");
    if (!Number.isFinite(p) || p < MIN_PRICE || !Number.isInteger(p)) { focusField("price"); return setErr(t("Indiquez un prix valide (nombre entier en DA).")); }
    setBusy(true);
    if (!(await pingNow(sb))) { setBusy(false); return setErr(t("Position introuvable : activez la localisation de votre appareil puis réessayez.")); }
    const { error } = bid
      ? await sb.from("flixi_bids").update({ price: p }).eq("id", bid.id)
      : await sb.from("flixi_bids").insert({ order_id: o.id, driver_id: profile.id, price: p });
    setBusy(false);
    if (error) return setErr(/row-level security|violates/i.test(error.message) ? t("enchère terminée") : t(error.message));
    setEditing(false); setPrice("");
    load();
  }
  async function withdraw() {
    if (!bid || !confirm(t("Retirer votre offre ?"))) return;
    await sb.from("flixi_bids").delete().eq("id", bid.id);
    setBid(null); load();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/driver/requests" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600">← {t("Retour aux demandes")}</Link>

      {/* 1) L'essentiel, d'un coup d'œil */}
      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-pink-50 px-3 py-1 text-base font-extrabold text-brand-pink">{o.ref}</span>
          {o.urgent && <span className="badge bg-rose-100 text-rose-700">⚡ {t("URGENT")}</span>}
        </div>
        <h1 className="text-2xl font-extrabold leading-snug">{w(o.from_wilaya)}{o.from_commune ? <span className="text-base font-semibold text-slate-500"> ({o.from_commune})</span> : null} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(o.to_wilaya)}{o.to_commune ? <span className="text-base font-semibold text-slate-500"> ({o.to_commune})</span> : null}</h1>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile icon="🚚" label={t("Véhicule")} value={o.vehicle_wanted ? t(o.vehicle_wanted) : t("Tout véhicule")} />
          <Tile icon="📦" label={t("Volume")} value={vol ?? t("Non précisé")} />
          <Tile icon="⚖️" label={t("Poids")} value={o.weight_kg ? `${o.weight_kg} kg` : t("Non précisé")} />
          <Tile icon="🗓" label={t("Départ")} value={o.depart_date ? t("{d} à {h}", { d: date(o.depart_date), h: (o.depart_time ?? "").slice(0, 5) }) : "—"} />
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-orange-50 via-pink-50 to-violet-50 p-4 text-center">
          <p className="text-sm font-bold text-slate-600">{t("Prix proposé par le client")}</p>
          <p className="text-4xl font-extrabold grad-text" dir="ltr">{da(o.client_price)}</p>
          {count > 0 && <p className="mt-1 text-xs font-semibold text-slate-500">{t(count > 1 ? "{n} offres déjà reçues" : "{n} offre déjà reçue", { n: count })}</p>}
        </div>
      </div>

      {/* 2) Que voulez-vous faire ? */}
      {err && <Alert>{err}</Alert>}
      {!approved ? <Alert kind="info">{t("Votre compte doit être approuvé par l'équipe Flixi Wassali avant de pouvoir proposer un prix.")}</Alert>
        : vehicleKo ? <Alert>🚚 {t("Cette demande est faite pour un autre type de véhicule que le vôtre ({v}).", { v: t(driver?.vehicle_type ?? "—") })}</Alert>
        : !open ? <Alert kind="info">{t("Le client est en train de choisir parmi les offres.")}</Alert>
        : !bid ? (
          <div className="card space-y-3 p-5">
            <p className="text-lg font-extrabold">{t("Que voulez-vous faire ?")}</p>
            <button disabled={busy} onClick={() => send(o.client_price)} className="btn btn-primary w-full !py-4 text-lg">✔ {t("J'accepte la course à {p}", { p: da(o.client_price) })}</button>
            <Net value={String(o.client_price)} />
            {!editing ? (
              <button onClick={() => setEditing(true)} className="btn btn-ghost w-full !py-3.5 text-base">💰 {t("Je propose mon prix")}</button>
            ) : (
              <div data-field="price" className="space-y-2 rounded-2xl border-2 border-violet-200 p-3">
                <label className="text-sm font-bold">{t("Mon prix (DA)")}</label>
                <input type="number" inputMode="numeric" min={MIN_PRICE} step={1} className="input !py-3 text-xl font-extrabold" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="ex : 15000" autoFocus />
                <Net value={price} />
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => send(Number(price))} className="btn btn-primary flex-1 !py-3 text-base">{t("Envoyer mon prix")}</button>
                  <button onClick={() => { setEditing(false); setPrice(""); }} className="btn btn-ghost !py-3 text-base">{t("Annuler")}</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card space-y-3 p-5">
            <p className="text-lg font-extrabold text-emerald-700">✔ {t("Votre offre est envoyée : {p}", { p: da(bid.price) })}</p>
            <Net value={String(bid.price)} />
            {!editing ? (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { setEditing(true); setPrice(String(bid.price)); }} className="btn btn-ghost !py-2.5 text-sm">✏ {t("Modifier mon prix")}</button>
                <button onClick={withdraw} className="btn btn-danger !py-2.5 text-sm">✖ {t("Retirer mon offre")}</button>
              </div>
            ) : (
              <div data-field="price" className="space-y-2 rounded-2xl border-2 border-violet-200 p-3">
                <input type="number" inputMode="numeric" min={MIN_PRICE} step={1} className="input !py-3 text-xl font-extrabold" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} />
                <Net value={price} />
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => send(Number(price))} className="btn btn-primary flex-1 !py-3 text-base">{t("Enregistrer le nouveau prix")}</button>
                  <button onClick={() => { setEditing(false); setPrice(""); }} className="btn btn-ghost !py-3 text-base">{t("Annuler")}</button>
                </div>
              </div>
            )}
            <ol className="space-y-1 rounded-2xl bg-violet-50 p-3 text-sm font-semibold text-slate-700">
              <li>1️⃣ {t("Discutez avec le client ci-dessous pour vous mettre d'accord sur le prix.")}</li>
              <li>2️⃣ {t("Le client valide le prix et vous choisit.")}</li>
              <li>3️⃣ {t("La course est confirmée : vos coordonnées et les siennes apparaissent.")}</li>
            </ol>
            <BidChat sb={sb} orderId={o.id} bidId={bid.id} />
          </div>
        )}

      {/* 3) Tous les détails de la course */}
      <div className="card space-y-2 p-5">
        <p className="text-lg font-extrabold">📋 {t("Détails de la course")}</p>
        {(o.from_address || o.to_address) && <p className="text-sm text-slate-600">📍 {o.from_address || "—"} → 🏁 {o.to_address || "—"}</p>}
        {o.description && <p className="text-sm text-slate-700">📝 {o.description}</p>}
        <OrderDetails order={o} sb={sb} maps />
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">🔒 {t("Le nom et le téléphone du client restent cachés jusqu'à la confirmation de la course.")}</p>
      </div>
    </div>
  );
}
