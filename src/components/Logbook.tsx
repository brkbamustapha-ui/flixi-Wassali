"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/Session";
import { ORDER_STATUS, da } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

type Row = {
  order_id: string; ref: string; goods_type: string; from_wilaya: string; from_commune: string | null; to_wilaya: string; to_commune: string | null;
  client_price: number; depart_date?: string | null; depart_time?: string | null; final_price: number | null; commission: number | null; bid_price: number | null; bid_status: string | null; bid_at: string | null;
  order_status: string; mine: boolean; matched_at: string | null; transit_at: string | null; driver_done_at: string | null; client_done_at: string | null;
  delivered_at: string | null; cancel_at: string | null; cancel_by: string | null; sort: string;
};

/** Carnet de bord du transporteur : chaque course (offre envoyée, confirmée, en route, livrée, annulée…) avec ses étapes datées. */
export default function Logbook() {
  const { sb } = useSession();
  const { t, w, date } = useI18n();
  const [rows, setRows] = useState<Row[] | null>(null);
  const load = useCallback(() => { sb.rpc("flixi_driver_logbook").then(({ data }) => setRows((data as Row[]) ?? [])); }, [sb]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 8000);
  const dt = (iso: string) => new Date(iso).toLocaleString("fr-DZ", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Algiers" });
  if (!rows) return null;

  return (
    <section id="carnet" className="space-y-3">
      <div>
        <h2 className="text-xl font-extrabold">📒 {t("Carnet de bord")}</h2>
        <p className="text-sm text-slate-500">{t("Toutes vos courses, de l'offre envoyée à la livraison, avec la date de chaque étape.")}</p>
      </div>
      {rows.length === 0 ? <p className="card p-5 text-sm font-semibold text-slate-500">{t("Aucune course enregistrée pour le moment.")}</p> : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => {
            const st = ORDER_STATUS[r.order_status];
            const steps: [string, string | null][] = [
              ["📨 " + t("Offre envoyée"), r.bid_at],
              ["✔ " + t("Course confirmée"), r.matched_at],
              ["🚚 " + t("En route"), r.transit_at],
              ["📦 " + t("Marchandise livrée (vous)"), r.driver_done_at],
              ["👤 " + t("Confirmée par le client"), r.client_done_at],
              ["🏁 " + t("Course terminée"), r.delivered_at],
              ["✖ " + t(r.cancel_by === "client" ? "Annulée par le client" : "Annulée par vous"), r.cancel_at && r.order_status === "cancelled" ? r.cancel_at : null],
            ];
            const done = steps.filter(([, d]) => d);
            const price = r.final_price ?? r.bid_price ?? r.client_price;
            const lost = !r.mine && r.bid_status === "rejected";
            return (
              <div key={r.order_id} className="card space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div><p className="text-xs font-extrabold text-brand-pink">{r.ref}</p><p className="font-extrabold">{w(r.from_wilaya)}{r.from_commune ? ` (${r.from_commune})` : ""} → {w(r.to_wilaya)}{r.to_commune ? ` (${r.to_commune})` : ""}</p></div>
                  {r.mine ? (r.order_status === "in_transit" && r.driver_done_at ? <span className="badge bg-amber-100 text-amber-800">{t("Livrée — en attente du client")}</span> : <span className={`badge ${st?.tone ?? ""}`}>{t(st?.label ?? r.order_status)}</span>) : lost ? <span className="badge bg-slate-100 text-slate-600">{t("Non retenue")}</span> : <span className="badge bg-violet-100 text-violet-700">{t("Offre en attente")}</span>}
                </div>
                {r.depart_date && <p className="text-xs font-bold text-orange-700">📅 {t("Chargement : {d} à {h}", { d: date(r.depart_date), h: (r.depart_time ?? "").slice(0, 5) })}</p>}
                <p className="text-sm font-bold">{da(price)}{r.mine && r.commission ? <span className="ms-2 text-xs font-semibold text-slate-500">({t("net {n}", { n: da(price - r.commission) })})</span> : null}</p>
                <ol className="space-y-1 border-s-2 border-violet-200 ps-3 text-xs">
                  {done.map(([label, d]) => <li key={label} className="flex justify-between gap-2"><span className="font-semibold">{label}</span><span className="text-slate-500" dir="ltr">{dt(d!)}</span></li>)}
                  {lost && <li className="font-semibold text-slate-500">{t("Le client a choisi un autre transporteur.")}</li>}
                </ol>
                {r.mine && ["matched", "in_transit"].includes(r.order_status) && !r.driver_done_at && <Link href={`/driver/orders/${r.order_id}`} className="btn btn-ghost w-full !py-1.5 text-xs">{t("Ouvrir la course")} →</Link>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
