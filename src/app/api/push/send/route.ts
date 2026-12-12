import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import * as webpush from "web-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Sub = { endpoint: string; p256dh: string; auth: string; lang?: string; role?: string };
type Body = { kind: string; params?: Record<string, string | number | null>; subs: Sub[] };

const money = (n: unknown) => `${Number(n ?? 0).toLocaleString("fr-FR").replace(/ | /g, " ")} DA`;

/** Texte de la notification (mêmes messages que dans l'application), dans la langue enregistrée par l'appareil. */
function message(kind: string, p: Record<string, string | number | null>, lang: string, role: string): { body: string; url: string } {
  const ref = String(p.ref ?? "");
  const route = p.from && p.to ? `${p.from} → ${p.to}` : ref;
  const L = lang === "ar" || lang === "dz" ? "ar" : lang === "en" ? "en" : "fr";
  const T: Record<string, Record<"fr" | "en" | "ar", string>> = {
    new_order_nearby: { fr: `Nouvelle demande dans votre zone (${route}) : ${money(p.price)}`, en: `New request in your area (${route}): ${money(p.price)}`, ar: `طلب جديد في منطقتك (${route}): ${money(p.price)}` },
    order_on_trip: { fr: `Nouvelle demande client sur votre trajet : ${ref} (${money(p.price)})`, en: `New client request on your route: ${ref} (${money(p.price)})`, ar: `طلب زبون جديد على مسارك: ${ref} (${money(p.price)})` },
    new_bid: { fr: `Nouvelle offre de ${money(p.price)} sur votre commande ${route}`, en: `New offer of ${money(p.price)} on your order ${route}`, ar: `عرض جديد بقيمة ${money(p.price)} على طلبك ${route}` },
    deal: { fr: `Affaire conclue ${ref} pour ${money(p.price)}`, en: `Deal confirmed ${ref} for ${money(p.price)}`, ar: `تم الاتفاق ${ref} بقيمة ${money(p.price)}` },
    message: { fr: `Nouveau message (${ref}) : ${p.text ?? ""}`, en: `New message (${ref}): ${p.text ?? ""}`, ar: `رسالة جديدة (${ref}): ${p.text ?? ""}` },
    in_transit: { fr: `Votre marchandise est en route (${route})`, en: `Your goods are on the way (${route})`, ar: `بضاعتك في الطريق (${route})` },
    done_wait: { fr: `Livraison confirmée pour ${ref} : confirmez à votre tour.`, en: `Delivery confirmed for ${ref}: please confirm too.`, ar: `تم تأكيد التسليم للرحلة ${ref}: أكّدوا بدوركم.` },
    done_reminder: { fr: `Rappel : confirmez la fin de la course ${ref}.`, en: `Reminder: confirm the end of trip ${ref}.`, ar: `تذكير: أكّدوا نهاية الرحلة ${ref}.` },
    delivery_overdue: { fr: `La date de livraison prévue de ${ref} est dépassée : confirmez la livraison.`, en: `The planned delivery date of ${ref} has passed: confirm the delivery.`, ar: `تجاوزت الرحلة ${ref} تاريخ التسليم المتوقع: أكّدوا التسليم.` },
    delivered: { fr: `Course terminée (${ref}) — pensez à noter l'autre partie`, en: `Trip completed (${ref}) — rate the other party`, ar: `انتهت الرحلة (${ref}) — قيّموا الطرف الآخر` },
    cancel_request: { fr: `Demande d'annulation de la course ${ref} : répondez maintenant.`, en: `Cancellation request for trip ${ref}: please answer now.`, ar: `طلب إلغاء الرحلة ${ref}: أجيبوا الآن.` },
    cancel_answer: { fr: `Réponse à votre demande d'annulation (${ref})`, en: `Answer to your cancellation request (${ref})`, ar: `رد على طلب الإلغاء (${ref})` },
    cancelled: { fr: `Course annulée (${ref})`, en: `Trip cancelled (${ref})`, ar: `تم إلغاء الرحلة (${ref})` },
  };
  const body = (T[kind] ?? { fr: "Nouvelle notification Flixi Wassali", en: "New Flixi Wassali notification", ar: "إشعار جديد من فليكسي وصّالي" })[L];
  const order = p.order ? String(p.order) : "";
  const r = role === "driver" ? "driver" : "client";
  const url = !order ? `/${r}` : kind === "new_order_nearby" || kind === "order_on_trip" ? `/driver/requests/${order}` : `/${r}/orders/${order}`;
  return { body, url };
}

export async function POST(req: Request) {
  const secret = process.env.PUSH_SECRET ?? "";
  const given = req.headers.get("x-push-secret") ?? "";
  const a = Buffer.from(secret), b = Buffer.from(given);
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return NextResponse.json({ error: "vapid" }, { status: 500 });
  webpush.setVapidDetails("mailto:support@flixi-wassali.dz", pub, priv);

  let data: Body;
  try { data = (await req.json()) as Body; } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  const subs = Array.isArray(data.subs) ? data.subs.slice(0, 10) : [];
  let sent = 0, gone = 0;
  await Promise.all(subs.map(async (s) => {
    const { body, url } = message(String(data.kind), data.params ?? {}, s.lang ?? "fr", s.role ?? "client");
    const payload = JSON.stringify({ title: "Flixi Wassali", body, url, tag: `${data.kind}:${data.params?.order ?? ""}` });
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600, urgency: "high" }); sent++; }
    catch (e) { if ((e as { statusCode?: number }).statusCode === 404 || (e as { statusCode?: number }).statusCode === 410) gone++; }
  }));
  return NextResponse.json({ sent, gone });
}
