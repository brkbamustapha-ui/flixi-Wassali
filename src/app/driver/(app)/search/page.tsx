"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/Session";
import { Spinner } from "@/components/ui";
import RequestCard from "@/components/RequestCard";
import { useBidUnread } from "@/components/BidChat";
import { vehicleOk } from "@/lib/format";
import { findWilaya, wilayasAlong } from "@/lib/wilayas";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { ORDER_COLS, type Order } from "@/lib/supabase";

type Bid = { id: string; order_id: string; price: number; status: string };
type Stat = { order_id: string; count: number };

/** 2ᵉ page du parcours transporteur : les annonces de clients qui correspondent à son trajet. Sinon, « Créer une annonce ». */
export default function DriverSearch() {
  const { sb, profile, driver } = useSession();
  const { t, w } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [q, setQ] = useState<{ from: string; to: string; fromCom: string; toCom: string } | null>(null);
  const unread = useBidUnread(sb);

  useEffect(() => { const p = new URLSearchParams(location.search); setQ({ from: p.get("from") ?? "", to: p.get("to") ?? "", fromCom: p.get("fromCom") ?? "", toCom: p.get("toCom") ?? "" }); }, []);
  const load = useCallback(async () => {
    const { data: o } = await sb.from("flixi_orders").select(ORDER_COLS).eq("status", "open").neq("client_id", profile.id).order("created_at", { ascending: false });
    const list = (o as unknown as Order[]) ?? [];
    const { data: b } = await sb.from("flixi_bids").select("id,order_id,price,status").eq("driver_id", profile.id);
    const { data: s } = list.length ? await sb.rpc("flixi_order_stats", { p_ids: list.map((x) => x.id) }) : { data: [] };
    setOrders(list); setBids((b as Bid[]) ?? []);
    setStats(Object.fromEntries(((s as Stat[]) ?? []).map((x) => [x.order_id, x])));
  }, [sb, profile.id]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 6000);

  // Annonces situées sur la route « départ → arrivée » du transporteur (dans le bon sens), communes filtrées si elles sont précisées.
  const list = useMemo(() => {
    if (!q || !orders) return [];
    const a = findWilaya(q.from), b = findWilaya(q.to);
    const route = a && b && q.from !== q.to ? wilayasAlong(a, b).map((x) => x.name) : [q.from, q.to];
    return orders.filter((o) => {
      const i = route.indexOf(o.from_wilaya), j = route.indexOf(o.to_wilaya);
      if (i < 0 || j < 0 || (route.length > 2 && j <= i)) return false;
      if (q.fromCom && o.from_wilaya === q.from && o.from_commune && o.from_commune !== q.fromCom) return false;
      if (q.toCom && o.to_wilaya === q.to && o.to_commune && o.to_commune !== q.toCom) return false;
      return vehicleOk(driver?.vehicle_type, o.vehicle_wanted);
    });
  }, [orders, q, driver?.vehicle_type]);

  if (!q || !orders) return <Spinner />;
  const qs = new URLSearchParams({ from: q.from, to: q.to });
  if (q.fromCom) qs.set("fromCom", q.fromCom);
  if (q.toCom) qs.set("toCom", q.toCom);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/driver" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600">← {t("Modifier la recherche")}</Link>
      <div className="card space-y-1 p-4">
        <p className="text-xl font-extrabold">{w(q.from)}{q.fromCom ? <span className="text-sm font-semibold text-slate-500"> ({q.fromCom})</span> : null} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(q.to)}{q.toCom ? <span className="text-sm font-semibold text-slate-500"> ({q.toCom})</span> : null}</p>
      </div>

      {list.length === 0 ? (
        <div className="card space-y-4 p-6 text-center">
          <div className="text-5xl">📭</div>
          <p className="text-lg font-extrabold">{t("Aucun client n'a d'annonce pour ce trajet pour le moment.")}</p>
          <p className="text-sm text-slate-500">{t("Créez votre annonce de trajet : les clients concernés pourront vous proposer leurs marchandises.")}</p>
          <Link href={`/driver/trips?${qs.toString()}`} className="btn btn-primary w-full !py-3.5 text-base">➕ {t("Créer une annonce")}</Link>
        </div>
      ) : (
        <>
          <p className="text-sm font-extrabold text-emerald-700">🟢 {t("{n} annonce(s) de clients correspondent à votre trajet", { n: list.length })}</p>
          <div className="space-y-3">
            {list.map((o) => {
              const mine = bids.find((b) => b.order_id === o.id && ["pending", "won"].includes(b.status));
              return <RequestCard key={o.id} o={o} count={stats[o.id]?.count ?? 0} mine={mine} msgs={mine ? unread[mine.id] ?? 0 : 0} />;
            })}
          </div>
          <Link href={`/driver/trips?${qs.toString()}`} className="btn btn-ghost w-full">➕ {t("Aucune ne convient ? Créer mon annonce de trajet")}</Link>
        </>
      )}
    </div>
  );
}
