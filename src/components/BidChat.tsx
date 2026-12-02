"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ChatThread } from "@/components/OrderChat";
import { useI18n } from "@/lib/i18n";

/** Pastille « messages non lus » par offre : { bid_id: n }. */
export function useBidUnread(sb: SupabaseClient) {
  const [map, setMap] = useState<Record<string, number>>({});
  useEffect(() => {
    const load = () => sb.rpc("flixi_bid_unread").then(({ data }) => setMap(Object.fromEntries(((data as { bid_id: string; n: number }[]) ?? []).map((x) => [x.bid_id, Number(x.n)]))));
    load();
    const i = window.setInterval(() => { if (document.visibilityState === "visible") load(); }, 4000);
    window.addEventListener("flixi:refresh", load); window.addEventListener("flixi:chat-read", load);
    return () => { window.clearInterval(i); window.removeEventListener("flixi:refresh", load); window.removeEventListener("flixi:chat-read", load); };
  }, [sb]);
  return map;
}

/** Discussion AVANT la validation du prix : le client et le transporteur (anonymes) se mettent d'accord par messages. */
export default function BidChat({ sb, orderId, bidId, open = true }: { sb: SupabaseClient; orderId: string; bidId: string; open?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-violet-200">
      <p className="bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800">💬 {t("Mettez-vous d'accord sur le prix par messages. Les noms et téléphones restent cachés jusqu'à la confirmation de la course.")}</p>
      <ChatThread sb={sb} orderId={orderId} bidId={bidId} open={open} other="" className="h-72" emptyText={t("Aucun message. Dites bonjour et discutez du prix, de l'heure ou du chargement.")} />
    </div>
  );
}
