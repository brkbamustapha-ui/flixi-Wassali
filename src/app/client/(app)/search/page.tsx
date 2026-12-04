"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/Session";
import { Spinner } from "@/components/ui";
import { Stars } from "@/components/RatePanel";
import type { PublicTrip } from "@/components/TripBidModal";
import { da, vehicleOk } from "@/lib/format";
import { tripServes } from "@/lib/tripMatch";
import { useI18n } from "@/lib/i18n";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

/** 2ᵉ page du parcours client : les transporteurs dont le trajet correspond. Sinon, bouton « Ajouter une annonce ». */
export default function ClientSearch() {
  const { sb } = useSession();
  const { t, w, date } = useI18n();
  const [trips, setTrips] = useState<PublicTrip[] | null>(null);
  const [q, setQ] = useState<{ from: string; to: string; vehicle: string; fromCom: string; toCom: string } | null>(null);

  useEffect(() => { const p = new URLSearchParams(location.search); setQ({ from: p.get("from") ?? "", to: p.get("to") ?? "", vehicle: p.get("vehicle") ?? "", fromCom: p.get("fromCom") ?? "", toCom: p.get("toCom") ?? "" }); }, []);
  const load = useCallback(async () => { const { data } = await sb.rpc("flixi_available_trips"); setTrips((data as PublicTrip[]) ?? []); }, [sb]);
  useEffect(() => { load(); }, [load]);
  useAutoRefresh(load, 8000);

  if (!q || !trips) return <Spinner />;
  const list = trips.filter((x) => !x.is_mine && x.phase === "bidding" && tripServes(x, q.from, q.to) && vehicleOk(x.vehicle_type, q.vehicle || undefined));
  const qs = `from=${encodeURIComponent(q.from)}&to=${encodeURIComponent(q.to)}${q.vehicle ? `&vehicle=${encodeURIComponent(q.vehicle)}` : ""}${q.fromCom ? `&fromCom=${encodeURIComponent(q.fromCom)}` : ""}${q.toCom ? `&toCom=${encodeURIComponent(q.toCom)}` : ""}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/client" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600">← {t("Modifier la recherche")}</Link>
      <div className="card space-y-1 p-4">
        <p className="text-xl font-extrabold">{w(q.from)}{q.fromCom ? <span className="text-sm font-semibold text-slate-500"> ({q.fromCom})</span> : null} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(q.to)}{q.toCom ? <span className="text-sm font-semibold text-slate-500"> ({q.toCom})</span> : null}</p>
        <p className="text-sm font-semibold text-slate-500">🚚 {q.vehicle ? t(q.vehicle) : t("Tout type de véhicule")}</p>
      </div>

      {list.length === 0 ? (
        <div className="card space-y-4 p-6 text-center">
          <div className="text-5xl">🚚</div>
          <p className="text-lg font-extrabold">{t("Aucun transporteur n'annonce ce trajet pour le moment.")}</p>
          <p className="text-sm text-slate-500">{t("Publiez votre annonce : les transporteurs vérifiés vous enverront leurs prix.")}</p>
          <Link href={`/client/new?${qs}`} className="btn btn-primary w-full !py-3.5 text-base">➕ {t("Ajouter une annonce")}</Link>
        </div>
      ) : (
        <>
          <p className="text-sm font-extrabold text-emerald-700">🟢 {t("{n} transporteur(s) correspondent à votre trajet", { n: list.length })}</p>
          <div className="space-y-3">
            {list.map((x) => (
              <Link key={x.id} href={`/client/trips?from=${encodeURIComponent(q.from)}&to=${encodeURIComponent(q.to)}`} className="card block space-y-2 p-4 transition active:scale-[0.99] hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="badge bg-violet-100 text-violet-700">🚚 {x.ref ?? t("Transporteur")}</span>
                  <span className="flex items-center gap-1.5">{(x.rating_count ?? 0) > 0 && <Stars value={x.rating ?? 0} />}{x.urgent && <span className="badge bg-rose-100 text-rose-700">⚡ {t("EXPRESS")}</span>}</span>
                </div>
                <p className="text-lg font-extrabold">{w(x.from_wilaya)} <span className="grad-text inline-block rtl:rotate-180">→</span> {w(x.to_wilaya)}{x.from_wilaya !== q.from && <span className="badge ms-2 bg-emerald-100 text-emerald-700">🛣 {t("passe par {w}", { w: w(q.from) })}</span>}</p>
                <p className="text-sm text-slate-600">🗓 {t("{d} à {h}", { d: date(x.depart_date), h: x.depart_time.slice(0, 5) })} · {t(x.vehicle_type)}</p>
                <div className="flex items-center justify-between border-t border-violet-50 pt-2">
                  <span className="text-sm font-bold">{x.best ? t("Meilleure offre : {p}", { p: da(x.best) }) : x.price ? t("Prix annoncé : {p}", { p: da(x.price) }) : ""}</span>
                  <span className="btn btn-primary !px-4 !py-2 text-sm">{t("Voir et proposer")} →</span>
                </div>
              </Link>
            ))}
          </div>
          <Link href={`/client/new?${qs}`} className="btn btn-ghost w-full">➕ {t("Aucun ne convient ? Ajouter mon annonce")}</Link>
        </>
      )}
    </div>
  );
}
