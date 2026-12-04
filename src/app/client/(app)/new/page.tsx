"use client";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useSession } from "@/components/Session";
import { Alert, Field, PriceBreakdown, Spinner } from "@/components/ui";
import { GOODS_TYPES, VEHICLE_TYPES, AUCTION_HOURS, MIN_PRICE, auctionPreview } from "@/lib/format";
import { compressImage } from "@/lib/images";
import { getPosition } from "@/lib/location";
import PhotoPicker from "@/components/PhotoPicker";
import AvailableDrivers from "@/components/AvailableDrivers";
import { WILAYAS, findWilaya, wilayaLabel, nearestWilaya, distKm } from "@/lib/wilayas";
import CommunePicker from "@/components/CommunePicker";
import { geocodeCommune, reverseCommune, matchCommune, loadCommunes, norm, type Commune } from "@/lib/geo";
import { useI18n } from "@/lib/i18n";
import { focusField } from "@/lib/formFocus";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="h-[340px] animate-pulse rounded-2xl bg-violet-100" /> });
type Pt = { lat: number; lng: number } | null;

export default function NewOrder() {
  const { sb, profile } = useSession();
  const router = useRouter();
  const { t, w, lang } = useI18n();
  const [goods, setGoods] = useState(GOODS_TYPES[0]);
  const [desc, setDesc] = useState("");
  const [weight, setWeight] = useState("");
  const [from, setFrom] = useState("Alger");
  const [to, setTo] = useState("Oran");
  const [fromAddr, setFromAddr] = useState("");
  const [toAddr, setToAddr] = useState("");
  const [fromPt, setFromPt] = useState<Pt>(null);
  const [toPt, setToPt] = useState<Pt>(null);
  const [placing, setPlacing] = useState<"from" | "to">("from");
  const [price, setPrice] = useState("");
  const [dDate, setDDate] = useState("");
  const [dTime, setDTime] = useState("08:00");
  const [handlers, setHandlers] = useState("0");
  const [floor, setFloor] = useState("");
  const [bring, setBring] = useState(false);
  const [fromCom, setFromCom] = useState("");
  const [toCom, setToCom] = useState("");
  const [fromList, setFromList] = useState<Commune[]>([]);
  const [toList, setToList] = useState<Commune[]>([]);
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number; key?: string | number } | null>(null);
  const [mapWarn, setMapWarn] = useState<{ from?: string; to?: string }>({});
  const [dims, setDims] = useState({ l: "", w: "", h: "" });
  const [photos, setPhotos] = useState<string[]>([]);
  const [arrDate, setArrDate] = useState("");
  const [arrTime, setArrTime] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [hours, setHours] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [renewMode, setRenewMode] = useState(false);
  const [republish, setRepublish] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const skip = useRef({ from: false, to: false });
  const pref = useRef<{ from: { w: string; c: string } | null; to: { w: string; c: string } | null }>({ from: null, to: null });

  // Mode « Modifier l'annonce » : ?edit=<id> — préremplit le formulaire (possible seulement avant la première offre)
  useEffect(() => {
    const q0 = new URLSearchParams(location.search);
    const renew = !!q0.get("renew");
    const repub = !!q0.get("republish");
    const id = q0.get("edit") ?? q0.get("renew") ?? q0.get("republish");
    if (!id) return;
    if (!repub) setEditId(id);
    setLoadingEdit(true); setRenewMode(renew); setRepublish(repub);
    sb.from("flixi_orders").select("*").eq("id", id).eq("client_id", profile.id).maybeSingle().then(async ({ data: o }) => {
      const x = o as Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
      if (!x || (repub ? !["cancelled", "expired"].includes(x.status) : renew ? x.status !== "expired" : x.status !== "open")) { setErr(t("Cette annonce ne peut plus être modifiée.")); return setLoadingEdit(false); }
      const { count } = (renew || repub) ? { count: 0 } : await sb.from("flixi_bids").select("id", { count: "exact", head: true }).eq("order_id", id);
      if ((count ?? 0) > 0) { setErr(t("Modification impossible : des offres ont déjà été faites.")); return setLoadingEdit(false); }
      skip.current = { from: x.from_wilaya !== "Alger", to: x.to_wilaya !== "Oran" };
      setGoods(x.goods_type); setDesc(x.description ?? ""); setWeight(x.weight_kg != null ? String(x.weight_kg) : "");
      setFrom(x.from_wilaya); setTo(x.to_wilaya); setFromAddr(x.from_address ?? ""); setToAddr(x.to_address ?? "");
      setFromCom(x.from_commune ?? ""); setToCom(x.to_commune ?? "");
      setFromPt(x.from_lat != null ? { lat: x.from_lat, lng: x.from_lng } : null); setToPt(x.to_lat != null ? { lat: x.to_lat, lng: x.to_lng } : null);
      setPrice(String(x.client_price)); setDDate(renew || repub ? "" : (x.depart_date ?? "")); setDTime((x.depart_time ?? "08:00").slice(0, 5));
      setHandlers(String(x.handlers_count ?? 0)); setFloor(x.floor_no != null ? String(x.floor_no) : ""); setBring(!!x.driver_brings_handlers);
      setDims({ l: x.length_cm != null ? String(x.length_cm) : "", w: x.width_cm != null ? String(x.width_cm) : "", h: x.height_cm != null ? String(x.height_cm) : "" });
      setPhotos([...(x.goods_img ? [x.goods_img] : []), ...(Array.isArray(x.extra_imgs) ? x.extra_imgs : [])]);
      setArrDate(x.want_arrival_date ?? ""); setArrTime(x.want_arrival_time ? String(x.want_arrival_time).slice(0, 5) : "");
      setVehicle(x.vehicle_wanted ?? ""); setHours(x.auction_hours != null ? String(x.auction_hours) : "");
      setLoadingEdit(false);
    });
  }, [sb, profile.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (new URLSearchParams(location.search).get("edit") || new URLSearchParams(location.search).get("renew") || new URLSearchParams(location.search).get("republish")) return;
    const q = new URLSearchParams(location.search);
    if (q.get("from") && findWilaya(q.get("from"))) { setFrom(q.get("from")!); if (q.get("fromCom")) pref.current.from = { w: q.get("from")!, c: q.get("fromCom")! }; }
    if (q.get("to") && findWilaya(q.get("to"))) { setTo(q.get("to")!); if (q.get("toCom")) pref.current.to = { w: q.get("to")!, c: q.get("toCom")! }; }
    if (q.get("vehicle") && (VEHICLE_TYPES as readonly string[]).includes(q.get("vehicle")!)) setVehicle(q.get("vehicle")!);
  }, []);
  useEffect(() => { if (skip.current.from) { skip.current.from = false; return; } setFromPt(null); if (pref.current.from?.w === from) { setFromCom(pref.current.from.c); pref.current.from = null; } else setFromCom(""); setMapWarn((m) => ({ ...m, from: undefined })); }, [from]);
  useEffect(() => { if (skip.current.to) { skip.current.to = false; return; } setToPt(null); if (pref.current.to?.w === to) { setToCom(pref.current.to.c); pref.current.to = null; } else setToCom(""); setMapWarn((m) => ({ ...m, to: undefined })); }, [to]);

  const wf = findWilaya(from)!, wt = findWilaya(to)!;
  const a = fromPt ?? { lat: wf.lat, lng: wf.lng };
  const b = toPt ?? { lat: wt.lat, lng: wt.lng };
  const priceN = Number(price);
  const priceOk = Number.isFinite(priceN) && priceN >= MIN_PRICE && Number.isInteger(priceN);
  const preview = auctionPreview(dDate, dTime);
  const today = new Date().toISOString().slice(0, 10);

  const markers = useMemo(() => [
    { ...a, color: "#ff7a1a", emoji: "📍", label: t("Départ : {w}", { w: w(from) }), onDrag: (lat: number, lng: number) => { setPlacing("from"); setFromPt({ lat, lng }); } },
    { ...b, color: "#7b3ff2", emoji: "🏁", label: t("Arrivée : {w}", { w: w(to) }), onDrag: (lat: number, lng: number) => { setPlacing("to"); setToPt({ lat, lng }); } },
  ], [a.lat, a.lng, b.lat, b.lng, from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  // Commune choisie -> la carte se centre dessus (synchronisation liste <-> carte)
  async function pickCommune(side: "from" | "to", c: string) {
    (side === "from" ? setFromCom : setToCom)(c);
    setMapWarn((m) => ({ ...m, [side]: undefined }));
    const wil = side === "from" ? wf : wt;
    const pt = c ? await geocodeCommune(c, wil.name) : null;
    if (pt) { (side === "from" ? setFromPt : setToPt)(pt); setPlacing(side); setFocus({ ...pt, zoom: 13, key: `${side}:${c}` }); }
  }
  // Point posé sur la carte -> on retrouve la commune ; on prévient si elle est hors de la wilaya choisie
  async function pickOnMap(lat: number, lng: number) {
    const side = placing, wil = side === "from" ? wf : wt, list = side === "from" ? fromList : toList;
    (side === "from" ? setFromPt : setToPt)({ lat, lng });
    const rev = await reverseCommune(lat, lng);
    if (!rev) return;
    const stateOk = !rev.state || norm(rev.state).includes(norm(wil.name)) || norm(wil.name).includes(norm(rev.state));
    if (!stateOk) return setMapWarn((m) => ({ ...m, [side]: t("Ce point est dans la wilaya de {a}, pas {b}.", { a: rev.state ?? "?", b: w(wil.name) }) }));
    const found = matchCommune(list, rev.commune);
    setMapWarn((m) => ({ ...m, [side]: undefined }));
    if (found) (side === "from" ? setFromCom : setToCom)(found[0]);
  }

  // Avertissement : le point choisi sur la carte semble hors de la wilaya indiquée
  const outside = (pt: Pt, wil: { name: string; lat: number; lng: number }) => {
    if (!pt) return null;
    const near = nearestWilaya(pt.lat, pt.lng);
    return near.name !== wil.name && distKm(pt, wil) > 60 ? near : null;
  };
  const fromOut = outside(fromPt, wf), toOut = outside(toPt, wt);

  /** GPS : remplit la wilaya, la commune, l'adresse et le point sur la carte du côté choisi (départ ou arrivée). */
  async function gpsFill(side: "from" | "to") {
    setErr("");
    const { pos, denied } = await getPosition();
    if (!pos) return setErr(denied ? t("Activez la localisation de votre appareil pour utiliser le GPS.") : t("Impossible d'obtenir votre position. Cliquez sur la carte pour placer le point."));
    const near = nearestWilaya(pos.lat, pos.lng);
    const cur = side === "from" ? from : to;
    if (near.name !== cur) { skip.current[side] = true; (side === "from" ? setFrom : setTo)(near.name); }
    (side === "from" ? setFromPt : setToPt)({ lat: pos.lat, lng: pos.lng });
    setPlacing(side); setFocus({ lat: pos.lat, lng: pos.lng, zoom: pos.approx ? 11 : 15, key: `gps:${side}:${Date.now()}` });
    const [list, rev] = await Promise.all([loadCommunes(near.code), reverseCommune(pos.lat, pos.lng)]);
    const found = rev ? matchCommune(list, rev.commune) : null;
    if (found) (side === "from" ? setFromCom : setToCom)(found[0]);
    (side === "from" ? setFromAddr : setToAddr)((prev) => prev || `GPS ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}${rev?.commune ? ` — ${rev.commune}` : ""}`);
  }

  function locate() {
    getPosition().then(({ pos }) => {
      if (!pos) return setErr(t("Impossible d'obtenir votre position. Cliquez sur la carte pour placer le point."));
      setErr("");
      (placing === "from" ? setFromPt : setToPt)({ lat: pos.lat, lng: pos.lng });
      setFocus({ lat: pos.lat, lng: pos.lng, zoom: pos.approx ? 11 : 15, key: `loc:${Date.now()}` });
    });
  }

  const bad = (field: string, msg: string) => { setErr(msg); focusField(field); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    if (!fromCom || !toCom) return bad(!fromCom ? "fromCom" : "toCom", t("Choisissez la commune de départ et la commune d'arrivée."));
    if (!fromAddr.trim()) return bad("fromAddr", t("Indiquez l'adresse de départ (ou utilisez le GPS)."));
    if (!toAddr.trim()) return bad("toAddr", t("Indiquez l'adresse d'arrivée (ou utilisez le GPS)."));
    if (from === to && fromCom === toCom && fromAddr.trim() === toAddr.trim()) return bad("toAddr", t("Départ et arrivée sont dans la même commune : précisez les adresses."));
    if (!priceOk) return bad("price", t("Indiquez un prix valide (nombre entier en DA)."));
    if (!preview) return bad("dDate", t("Choisissez la date et l'heure de départ."));
    if (!preview.ok) return bad("dDate", t("Le départ doit être dans au moins 10 minutes."));
    if (arrDate && arrDate < dDate) return bad("arrDate", t("La date d'arrivée souhaitée ne peut pas précéder le départ."));
    setBusy(true);
    if (editId) {
      const { error } = await sb.rpc("flixi_update_order", { p_order: editId, p_data: {
        goods_type: goods, description: desc || null, weight_kg: weight ? Number(weight) : null,
        from_wilaya: from, from_address: fromAddr || null, from_lat: a.lat, from_lng: a.lng,
        to_wilaya: to, to_address: toAddr || null, to_lat: b.lat, to_lng: b.lng, client_price: priceN, depart_date: dDate, depart_time: dTime, ...(renewMode ? { renew: true } : {}),
        handlers_count: Number(handlers) || 0, floor_no: floor !== "" ? Number(floor) : null, driver_brings_handlers: Number(handlers) > 0 && bring,
        from_commune: fromCom, to_commune: toCom, goods_img: photos[0] ?? null, extra_imgs: photos.slice(1), length_cm: dims.l ? Number(dims.l) : null, width_cm: dims.w ? Number(dims.w) : null, height_cm: dims.h ? Number(dims.h) : null,
        want_arrival_date: arrDate || null, want_arrival_time: arrDate && arrTime ? arrTime : null, vehicle_wanted: vehicle || null, auction_hours: hours ? Number(hours) : null,
      } });
      setBusy(false);
      if (error) return setErr(t(error.message));
      return router.push(`/client/orders/${editId}`);
    }
    const { data, error } = await sb.from("flixi_orders").insert({
      client_id: profile.id, goods_type: goods, description: desc || null, weight_kg: weight ? Number(weight) : null,
      from_wilaya: from, from_address: fromAddr || null, from_lat: a.lat, from_lng: a.lng,
      to_wilaya: to, to_address: toAddr || null, to_lat: b.lat, to_lng: b.lng, client_price: priceN, depart_date: dDate, depart_time: dTime,
      handling: Number(handlers) > 0, handlers_count: Number(handlers) || 0, floor_no: floor !== "" ? Number(floor) : null, driver_brings_handlers: Number(handlers) > 0 && bring,
      from_commune: fromCom, to_commune: toCom, goods_img: photos[0] ?? null, extra_imgs: photos.slice(1), length_cm: dims.l ? Number(dims.l) : null, width_cm: dims.w ? Number(dims.w) : null, height_cm: dims.h ? Number(dims.h) : null,
      want_arrival_date: arrDate || null, want_arrival_time: arrDate && arrTime ? arrTime : null, vehicle_wanted: vehicle || null, auction_hours: hours ? Number(hours) : null,
    }).select("id").single();
    if (error) { setBusy(false); return setErr(t(error.message)); }
    router.push(`/client/orders/${data.id}`);
  }

  if (loadingEdit) return <Spinner />;
  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-5">
      <div className="card space-y-4 p-5 sm:p-6 lg:col-span-3">
        <h1 className="text-2xl font-extrabold">{republish ? t("Republier mon annonce") : editId ? (renewMode ? t("Renouveler mon annonce") : t("Modifier mon annonce")) : t("Nouvelle commande")}</h1>
        {republish && <Alert kind="info">🔁 {t("Republiez votre annonce : vérifiez les informations et choisissez une nouvelle date et heure de départ.")}</Alert>}
        {editId && <Alert kind="info">{renewMode ? "🔁 " + t("Renouvelez votre annonce : choisissez une nouvelle date et heure de départ.") : "✏ " + t("Vous pouvez modifier votre annonce tant qu'aucun transporteur n'a fait d'offre.")}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Type de marchandise")}><select className="select" value={goods} onChange={(e) => setGoods(e.target.value)}>{GOODS_TYPES.map((g) => <option key={g} value={g}>{t(g)}</option>)}</select></Field>
          <Field label={t("Poids approximatif (kg)")}><input className="input" type="number" min={0} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder={t("ex : 250")} /></Field>
        </div>
        <Field label={t("Description")}><textarea className="textarea" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t("Dimensions, nombre de colis, fragile…")} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t("Longueur (cm)")}><input className="input" type="number" min={1} value={dims.l} onChange={(e) => setDims({ ...dims, l: e.target.value })} dir="ltr" /></Field>
          <Field label={t("Largeur (cm)")}><input className="input" type="number" min={1} value={dims.w} onChange={(e) => setDims({ ...dims, w: e.target.value })} dir="ltr" /></Field>
          <Field label={t("Hauteur (cm)")}><input className="input" type="number" min={1} value={dims.h} onChange={(e) => setDims({ ...dims, h: e.target.value })} dir="ltr" /></Field>
        </div>
        <div className="space-y-3 rounded-2xl bg-violet-50 p-4">
          <p className="text-sm font-extrabold">🏋 {t("Manutention (chargement / déchargement)")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("Nombre de manutentionnaires nécessaires")} hint={t("0 = aucune manutention.")}><input className="input" type="number" min={0} max={20} value={handlers} onChange={(e) => setHandlers(e.target.value)} dir="ltr" /></Field>
            <Field label={t("Étage où se trouve la marchandise")} hint={t("0 = rez-de-chaussée. Laissez vide si sans objet.")}><input className="input" type="number" min={-3} max={60} value={floor} onChange={(e) => setFloor(e.target.value)} dir="ltr" /></Field>
          </div>
          {Number(handlers) > 0 && <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-4 w-4 accent-pink-600" checked={bring} onChange={(e) => setBring(e.target.checked)} />{t("Le chauffeur amène les manutentionnaires avec lui")}</label>}
        </div>
        <PhotoPicker photos={photos} onChange={setPhotos} onError={setErr} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-2xl bg-orange-50/60 p-4">
            <Field label={"📍 " + t("Wilaya de départ")}><select className="select" value={from} onChange={(e) => setFrom(e.target.value)}>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{wilayaLabel(x, lang)}</option>)}</select></Field>
            <div data-field="fromCom"><CommunePicker code={wf.code} value={fromCom} onChange={(c) => pickCommune("from", c)} onList={setFromList} label={t("Commune de départ")} /></div>
            <button type="button" onClick={() => gpsFill("from")} className="btn btn-ghost w-full !py-1.5 text-sm">📍 {t("Utiliser ma position (GPS) pour le départ")}</button>
            <Field name="fromAddr" label={t("Adresse de départ") + " *"}><input className="input" value={fromAddr} onChange={(e) => setFromAddr(e.target.value)} placeholder={t("Commune, rue…")} /></Field>
          </div>
          <div className="space-y-3 rounded-2xl bg-violet-50 p-4">
            <Field label={"🏁 " + t("Wilaya d'arrivée")}><select className="select" value={to} onChange={(e) => setTo(e.target.value)}>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{wilayaLabel(x, lang)}</option>)}</select></Field>
            <div data-field="toCom"><CommunePicker code={wt.code} value={toCom} onChange={(c) => pickCommune("to", c)} onList={setToList} label={t("Commune d'arrivée")} /></div>
            <button type="button" onClick={() => gpsFill("to")} className="btn btn-ghost w-full !py-1.5 text-sm">📍 {t("Utiliser ma position (GPS) pour l'arrivée")}</button>
            <Field name="toAddr" label={t("Adresse d'arrivée") + " *"}><input className="input" value={toAddr} onChange={(e) => setToAddr(e.target.value)} placeholder={t("Commune, rue…")} /></Field>
          </div>
        </div>
        {!editId && <AvailableDrivers from={from} to={to} vehicle={vehicle} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="dDate" label={"🗓 " + t("Date de départ")}><input className="input" type="date" min={today} required value={dDate} onChange={(e) => setDDate(e.target.value)} dir="ltr" /></Field>
          <Field label={"🕗 " + t("Heure de départ")}><input className="input" type="time" required value={dTime} onChange={(e) => setDTime(e.target.value)} dir="ltr" /></Field>
        </div>
        {preview && !preview.ok && <Alert>{t("Le départ doit être dans au moins 10 minutes.")}</Alert>}
        {preview?.ok && preview.urgent && <Alert kind="info">⚡ {t("Départ dans moins de 2 heures : votre commande sera marquée URGENTE et mise en avant auprès des transporteurs.")}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="arrDate" label={"🏁 " + t("Date d'arrivée souhaitée")}><input className="input" type="date" min={dDate || today} value={arrDate} onChange={(e) => setArrDate(e.target.value)} dir="ltr" /></Field>
          <Field label={"🕗 " + t("Heure d'arrivée souhaitée")}><input className="input" type="time" value={arrTime} onChange={(e) => setArrTime(e.target.value)} dir="ltr" disabled={!arrDate} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={"🚚 " + t("Moyen de transport souhaité")}><select className="select" value={vehicle} onChange={(e) => setVehicle(e.target.value)}><option value="">{t("Indifférent")}</option>{VEHICLE_TYPES.map((v) => <option key={v} value={v}>{t(v)}</option>)}</select></Field>
          <Field label={"⏱ " + t("Durée de l'enchère")} hint={t("Chargement rapide ? Choisissez une durée : à l'échéance, la meilleure offre est retenue.")}>
            <select className="select" value={hours} onChange={(e) => setHours(e.target.value)}><option value="">{t("Jusqu'à ce que je la termine")}</option>{AUCTION_HOURS.map((h) => <option key={h} value={h}>{t("{h} h", { h })}</option>)}</select>
          </Field>
        </div>
        <Alert kind="info">🔓 {hours ? t("L'enchère est ouverte à tous les transporteurs pendant {h} h (vous pouvez la terminer avant). Le prix le plus bas gagne.", { h: hours }) : t("L'enchère reste ouverte à tous les transporteurs jusqu'à ce que VOUS la terminiez. Le prix le plus bas gagne.")}</Alert>
        <Field name="price" label={t("Votre prix (DA)")} hint={t("Prix libre. Les transporteurs peuvent accepter ce prix ou proposer moins cher. Vous ne payez que le prix convenu : la commission est à la charge du transporteur.")}>
          <input className="input !text-lg !font-extrabold" type="number" min={MIN_PRICE} step={1} required value={price} onChange={(e) => setPrice(e.target.value)} placeholder={t("ex : 8000")} dir="ltr" />
        </Field>
        {price && !priceOk && <Alert>{t("Indiquez un prix valide (nombre entier en DA).")}</Alert>}
        {priceOk && <PriceBreakdown price={priceN} role="client" />}
        {err && <Alert>{err}</Alert>}
        <button disabled={busy || !priceOk} className="btn btn-primary w-full !py-3.5 text-base">{busy ? t("Publication…") : editId ? (renewMode ? t("Renouveler l'annonce") : t("Enregistrer les modifications")) : t("Publier ma commande")}</button>
      </div>
      <div className="card space-y-3 p-4 lg:col-span-2 lg:self-start lg:sticky lg:top-24">
        <p className="font-extrabold">{t("Carte")}</p>
        <div className="grid grid-cols-2 gap-2 text-sm font-bold">
          <button type="button" onClick={() => setPlacing("from")} className={`rounded-xl border-2 py-2 ${placing === "from" ? "border-brand-orange bg-orange-50" : "border-transparent bg-slate-50"}`}>📍 {t("Placer le départ")}</button>
          <button type="button" onClick={() => setPlacing("to")} className={`rounded-xl border-2 py-2 ${placing === "to" ? "border-brand-violet bg-violet-50" : "border-transparent bg-slate-50"}`}>🏁 {t("Placer l'arrivée")}</button>
        </div>
        <MapView height={420} markers={markers} line={[[a.lat, a.lng], [b.lat, b.lng]]} onPick={pickOnMap} focus={focus} />
        <button type="button" onClick={locate} className="btn btn-ghost w-full text-sm">🎯 {t("Utiliser ma position actuelle")}</button>
        <p className="text-xs text-slate-500">{t("Cliquez sur la carte pour préciser l'adresse exacte du point choisi.")}</p>
        {mapWarn.from && <Alert>⚠ {mapWarn.from}</Alert>}
        {mapWarn.to && <Alert>⚠ {mapWarn.to}</Alert>}
        {fromOut && !mapWarn.from && <Alert>⚠ {t("Le point de départ placé sur la carte semble être dans la wilaya de {a}, et non {b}. Vérifiez votre choix.", { a: w(fromOut.name), b: w(from) })}</Alert>}
        {toOut && !mapWarn.to && <Alert>⚠ {t("Le point d'arrivée placé sur la carte semble être dans la wilaya de {a}, et non {b}. Vérifiez votre choix.", { a: w(toOut.name), b: w(to) })}</Alert>}
      </div>
    </form>
  );
}
