"use client";
import { useCallback } from "react";
import { da } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

export type Notif = {
  id: string; kind: string; read?: boolean; created_at?: string;
  params: { from?: string; to?: string; price?: number; by?: string; count?: number; accepted?: boolean; order?: string; ref?: string; text?: string; stars?: number; approved?: boolean; trip?: string; fee?: number | null; cancelled?: boolean };
};

/** Texte lisible d'une notification + lien vers la page concernée. */
export function useNotifText(role: "client" | "driver") {
  const { t, w } = useI18n();
  const text = useCallback((n: Notif) => {
    const r = n.params.from && n.params.to ? `${w(n.params.from)} → ${w(n.params.to)}` : n.params.ref ?? "";
    switch (n.kind) {
      case "new_bid": return t("Nouvelle offre de {p} sur votre commande {r}", { p: da(n.params.price), r });
      case "new_trip_bid": return t("Nouvelle offre de {p} sur votre trajet {r}", { p: da(n.params.price), r });
      case "order_on_trip": return t("Nouvelle demande client sur votre trajet {tr} : {r} ({p})", { tr: n.params.trip ?? "", r, p: da(n.params.price) });
      case "new_order_nearby": return t("Nouvelle demande dans votre zone ({r}) : {p}", { r, p: da(n.params.price) });
      case "deal": return t("Affaire conclue {r} pour {p}", { p: da(n.params.price), r });
      case "cancel_answer": return n.params.accepted
        ? (n.params.fee ? t("Annulation acceptée AVEC frais ({r}) : {f} à régler directement au transporteur.", { r, f: da(n.params.fee) }) : t("Votre demande d'annulation a été acceptée ({r})", { r }))
        : t("Votre demande d'annulation a été refusée ({r})", { r });
      case "cancel_request": return t("Demande d'annulation de la course {r} : répondez maintenant (l'administration est prévenue en même temps).", { r: n.params.ref ?? r });
      case "cancel_resolved": return n.params.cancelled ? t("L'administration a tranché : la course {r} est annulée.", { r: n.params.ref ?? r }) : t("L'administration a tranché : la course {r} continue.", { r: n.params.ref ?? r });
      case "cancel_review": return t("L'administration a validé l'annulation de la course {r} : c'est à vous de l'accepter ou de la refuser.", { r: n.params.ref ?? r });
      case "cancel_admin_ok": return t("L'administration a validé votre demande d'annulation ({r}) : en attente de l'autre partie.", { r: n.params.ref ?? r });
      case "cancel_refused": return t("L'administration a refusé votre demande d'annulation ({r}).", { r: n.params.ref ?? r });
      case "done_reminder": return n.params.by === "client" ? t("Rappel : le transporteur a livré la course {r}. Confirmez la fin de la course pour la terminer.", { r: n.params.ref ?? r }) : t("Rappel : la course {r} n'est pas terminée. Confirmez la fin de la course pour la finaliser.", { r: n.params.ref ?? r });
      case "delivery_overdue": return t("La date de livraison prévue de la course {r} est dépassée : confirmez la livraison dès que la marchandise est livrée.", { r: n.params.ref ?? r });
      case "cancelled": return t("Course annulée par {who} ({r})", { who: n.params.by === "driver" ? t("le transporteur") : t("le client"), r });
      case "warning": return t("Avertissement {n}/2 : au bout de 2 avertissements votre compte est banni.", { n: n.params.count ?? 1 });
      case "bid_message": return t("Nouveau message sur l'offre {r} : {m}", { r: n.params.ref ?? "", m: n.params.text ?? "" });
      case "message": return t("Nouveau message ({r}) : {m}", { r: n.params.ref ?? "", m: n.params.text ?? "" });
      case "in_transit": return t("Votre marchandise est en route ({r})", { r });
      case "done_wait": return t("{who} a confirmé la fin de la course {r} : confirmez à votre tour.", { who: n.params.by === "driver" ? t("Le transporteur") : t("Le client"), r });
      case "delivered": return t("Course terminée ({r}) — pensez à noter l'autre partie", { r });
      case "rating": return t("Vous avez reçu une note de {n}/5 ({r})", { n: n.params.stars ?? 0, r: n.params.ref ?? "" });
      case "ban_lifted": return t("Votre bannissement a été levé par l'équipe.");
      case "change_decision": return n.params.approved ? t("Votre demande de modification a été acceptée.") : t("Votre demande de modification a été refusée.");
      default: return t("Nouvelle notification");
    }
  }, [t, w]);
  const href = useCallback((n: Notif): string | undefined => {
    if (n.kind === "order_on_trip" || n.kind === "new_order_nearby") return n.params.order ? `/driver/requests/${n.params.order}` : "/driver/requests";
    if (n.kind === "bid_message") return n.params.order ? (role === "driver" ? `/driver/requests/${n.params.order}` : `/client/orders/${n.params.order}`) : undefined;
    const o = n.params.order;
    if (o) return `/${role}/orders/${o}`;
    if (n.kind === "new_trip_bid") return "/driver/trips";
    if (n.kind === "change_decision") return `/${role}/account`;
    return undefined;
  }, [role]);
  return { text, href };
}
