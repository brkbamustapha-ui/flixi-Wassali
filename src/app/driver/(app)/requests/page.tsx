"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSession } from "@/components/Session";
import { Alert, Empty, Spinner } from "@/components/ui";
import { da, vehicleOk, volumeM3, fmtVolume } from "@/lib/format";
import { WILAYAS, findWilaya, wilayasAlong } from "@/lib/wilayas";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { useBidUnread } from "@/components/BidChat";
import { ORDER_COLS, type Order } from "@/lib/supabase";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="h-[300px] animate-pulse rounded-2xl bg-violet-100" /> });
type Bid = { id: string; order_id: string; price: number; status: string };
type Stat = { order_id: string; best: number | null; count: number; phase: string };

/** Une petite « étiquette » simple : icône + valeur. */
function Chip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-sm font-bold text-slate-800"><span className="text-base">{icon}</span>{children}</span>;
}

export default function Requests() {
  const { sb, profile, driver } = useSession();
  const { t, w, date } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [corr, setCorr] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const unread = useBidUnread(sb);
  const approved = driver?.approval === "approved";

  const load = useCallback(async () => {
    await sb.rpc("flixi_settle_all");
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("status", "open").neq("client_id", profile.id).order("created_at", { ascending: false });
    const list = (o as unknown as Order[]) ?? [];
    const { data: b } = await sb.from("flixi_bids").select("id,order_id,price,status").eq("driver_id", profile.id);
    const { data: s } = list.length ? await sb.rpc("flixi_order_stats", { p_ids: list.map((x) => x.id) }) : { data: [] };
    setOrders(list);
    setBids((b as Bid[]) ?? []);
    setStats(Object.fromEntries(((s as Stat[]) ?? []).map((x) => [x.order_id, x])));
  }, [sb, profile.id]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 5000);

  // « Adapter à mon trajet » : le départ et l'arrivée choisis ci-dessous servent de route ; on ne garde que les demandes situées sur cette route, dans le bon sens.
  const route = useMemo(() => (corr && findWilaya(from) && findWilaya(to) && from !== to ? wilayasAlong(findWilaya(from)!, findWilaya(to)!).map((x) => x.name) : null), [corr, from, to]);
  const myVehicle = driver?.vehicle_type;
  const fits = useMemo(() => (orders ?? []).filter((o) => vehicleOk(myVehicle, o.vehicle_wanted)), [orders, myVehicle]);
  const list = useMemo(() => fits.filter((o) => (route ? route.indexOf(o.from_wilaya) >= 0 && route.indexOf(o.to_wilaya) >= route.indexOf(o.from_wilaya) && route.indexOf(o.to_wilaya) >= 0 : (!from || o.from_wilaya === from) && (!to || o.to_wilaya === to))), [fits, from, to, route]);
  const hiddenByVehicle = (orders?.length ?? 0) - fits.length;
  const markers = useMemo(() => list.filter((o) => o.from_lat != null).map((o) => ({ lat: o.from_lat!, lng: o.from_lng!, color: "#ff2e7e", emoji: "📦", label: `${o.ref} → ${w(o.to_wilaya)} · ${da(o.client_price)}` })), [list, w]);

  if (!orders) return <Spinner />;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">📦 {t("Demandes de transport")}</h1>
        <p className="text-sm text-slate-500">{t("Touchez une demande pour voir tous les détails, puis acceptez-la ou proposez votre prix.")}</p>
      </div>
      {!approved && <Alert kind="info">{t("Votre compte doit être approuvé par l'équipe Flixi Wassali avant de pouvoir proposer un prix.")}</Alert>}
      <p className="text-sm font-bold text-emerald-700">🟢 {t("{n} offre(s) client en ligne en ce moment", { n: fits.length })}</p>

      <div className="card grid gap-3 p-4 sm:grid-cols-2">
        <select className="select" value={from} onChange={(e) => setFrom(e.target.value)}><option value="">{t("Départ : toutes les wilayas")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select>
        <select className="select" value={to} onChange={(e) => setTo(e.target.value)}><option value="">{t("Arrivée : toutes les wilayas")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select>
        <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2"><input type="checkbox" className="h-5 w-5 accent-pink-600" checked={corr} onChange={(e) => setCorr(e.target.checked)} />🧭 {t("Adapter les demandes à mon trajet (là où je veux aller)")}</label>
        {corr && !route && <p className="text-xs font-semibold text-amber-700 sm:col-span-2">{t("Choisissez votre départ et votre arrivée dans les filtres ci-dessus : les demandes seront adaptées à ce trajet.")}</p>}
        {corr && route && <p className="text-xs font-semibold text-slate-600 sm:col-span-2">{t("Demandes situées sur votre route : {r}", { r: route.map((n) => w(n)).join(" → ") })}</p>}
      </div>

      {hiddenByVehicle > 0 && <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800">🚚 {t("{n} demande(s) masquée(s) : elles demandent un autre type de véhicule que le vôtre ({v}).", { n: hiddenByVehicle, v: t(myVehicle ?? "—") })}</p>}

      {markers.length > 0 && (
        <div>
          <button onClick={() => setShowMap(!showMap)} className="btn btn-ghost w-full !py-2 text-sm">🗺 {showMap ? t("Cacher la carte") : t("Voir les demandes sur la carte")}</button>
          {showMap && <div className="mt-2"><MapView height={260} markers={markers} /></div>}
        </div>
      )}

      {list.length === 0 ? <Empty icon="📭" title={t("Aucune demande ouverte")} text={t("Revenez bientôt : vous serez prévenu quand un client publie une demande dans votre zone.")} /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((o) => {
            const st = stats[o.id];
            const mine = bids.find((b) => b.order_id === o.id && ["pending", "won"].includes(b.status));
            const vol = fmtVolume(volumeM3(o.length_cm, o.width_cm, o.height_cm));
            const msgs = mine ? unread[mine.id] ?? 0 : 0;
            return (
              <Link key={o.id} href={`/driver/requests/${o.id}`} className="card block space-y-3 p-4 transition active:scale-[0.99] hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-pink-50 px-2.5 py-1 text-sm font-extrabold text-brand-pink">{o.ref}</span>
                  <span className="flex items-center gap-1.5">
                    {o.urgent && <span className="badge bg-rose-100 text-rose-700">⚡ {t("URGENT")}</span>}
                    {msgs > 0 && <span className="badge bg-rose-600 text-white">💬 {msgs}</span>}
                  </span>
                </div>
                <p className="text-xl font-extrabold leading-snug">{w(o.from_wilaya)} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(o.to_wilaya)}</p>
                <div className="flex flex-wrap gap-2">
                  <Chip icon="🚚">{o.vehicle_wanted ? t(o.vehicle_wanted) : t("Tout véhicule")}</Chip>
                  <Chip icon="📦">{vol ?? t("Volume non précisé")}</Chip>
                  <Chip icon="⚖️">{o.weight_kg ? `${o.weight_kg} kg` : t("Poids non précisé")}</Chip>
                  <Chip icon="🗓">{o.depart_date ? t("{d} à {h}", { d: date(o.depart_date), h: (o.depart_time ?? "").slice(0, 5) }) : "—"}</Chip>
                </div>
                <div className="flex items-end justify-between gap-2 border-t border-violet-50 pt-3">
                  <div><p className="text-xs font-bold text-slate-500">{t("Prix du client")}</p><p className="text-2xl font-extrabold" dir="ltr">{da(o.client_price)}</p></div>
                  {mine
                    ? <span className="badge bg-emerald-100 !px-3 !py-1.5 text-sm text-emerald-700">✔ {t("Votre offre : {p}", { p: da(mine.price) })}</span>
                    : <span className="btn btn-primary !px-4 !py-2 text-sm">{t("Voir la course")} →</span>}
                </div>
                {st && st.count > 0 && <p className="text-xs font-semibold text-slate-500">{t(st.count > 1 ? "{n} offres déjà reçues" : "{n} offre déjà reçue", { n: st.count })}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
