"use client";
import Link from "next/link";
import { da, volumeM3, fmtVolume } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Order } from "@/lib/supabase";

/** Une petite « étiquette » simple : icône + valeur. */
function Chip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-sm font-bold text-slate-800"><span className="text-base">{icon}</span>{children}</span>;
}

/** Carte simple d'une demande de client : référence, trajet, véhicule, volume, poids, date et prix. */
export default function RequestCard({ o, count = 0, mine, msgs = 0 }: { o: Order; count?: number; mine?: { price: number } | null; msgs?: number }) {
  const { t, w, date } = useI18n();
  const vol = fmtVolume(volumeM3(o.length_cm, o.width_cm, o.height_cm));
  return (
    <Link href={`/driver/requests/${o.id}`} className="card block space-y-3 p-4 transition active:scale-[0.99] hover:-translate-y-0.5">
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
        {o.has_img && <Chip icon="📷">{t("Photos")}</Chip>}
        <Chip icon="📅">{o.depart_date ? t("Chargement : {d} à {h}", { d: date(o.depart_date), h: (o.depart_time ?? "").slice(0, 5) }) : "—"}</Chip>
      </div>
      <div className="flex items-end justify-between gap-2 border-t border-violet-50 pt-3">
        <div><p className="text-xs font-bold text-slate-500">{t("Prix du client")}</p><p className="text-2xl font-extrabold" dir="ltr">{da(o.client_price)}</p></div>
        {mine
          ? <span className="badge bg-emerald-100 !px-3 !py-1.5 text-sm text-emerald-700">✔ {t("Votre offre : {p}", { p: da(mine.price) })}</span>
          : <span className="btn btn-primary !px-4 !py-2 text-sm">{t("Voir la course")} →</span>}
      </div>
      {count > 0 && <p className="text-xs font-semibold text-slate-500">{t(count > 1 ? "{n} offres déjà reçues" : "{n} offre déjà reçue", { n: count })}</p>}
    </Link>
  );
}
