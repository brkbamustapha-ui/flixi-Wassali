"use client";

import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { useState } from "react";
import { Field } from "@/components/ui";
import { WILAYAS, findWilaya } from "@/lib/wilayas";
import CommunePicker from "@/components/CommunePicker";
import { useSession } from "@/components/Session";
import { VEHICLE_TYPES } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

export default function ClientHome() {
  const { profile } = useSession();
  const { t, w } = useI18n();
  const router = useRouter();
  const [sFrom, setSFrom] = useState("");
  const [sTo, setSTo] = useState("");
  const [sVeh, setSVeh] = useState("");
  const [sFromCom, setSFromCom] = useState("");
  const [sToCom, setSToCom] = useState("");
  const [sErr, setSErr] = useState("");
  function search(e: React.FormEvent) {
    e.preventDefault();
    if (!sFrom || !sTo) { setSErr(t("Choisissez la wilaya de départ et la wilaya d'arrivée.")); return; }
    const q = new URLSearchParams({ from: sFrom, to: sTo });
    if (sVeh) q.set("vehicle", sVeh);
    if (sFromCom) q.set("fromCom", sFromCom);
    if (sToCom) q.set("toCom", sToCom);
    router.push(`/client/search?${q.toString()}`);
  }


  return (
    <div className="space-y-6">
      <div className="flex justify-center pt-2"><Logo size={56} /></div>
      <form onSubmit={search} className="card mx-auto max-w-2xl space-y-4 p-5 sm:p-6">
        <div>
          <p className="text-sm font-bold text-slate-500">{t("Bonjour {name}", { name: profile.first_name })} 👋</p>
          <h1 className="text-2xl font-extrabold">{t("Où voulez-vous envoyer votre marchandise ?")}</h1>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-3"><Field label={"📍 " + t("Départ")} name="sFrom"><select className="select" value={sFrom} onChange={(e) => { setSFrom(e.target.value); setSFromCom(""); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
            {findWilaya(sFrom) && <CommunePicker code={findWilaya(sFrom)!.code} value={sFromCom} onChange={setSFromCom} label={t("Commune de départ")} optional />}</div>
          <div className="space-y-3"><Field label={"🏁 " + t("Arrivée")} name="sTo"><select className="select" value={sTo} onChange={(e) => { setSTo(e.target.value); setSToCom(""); setSErr(""); }}><option value="">{t("Choisir la wilaya")}</option>{WILAYAS.map((x) => <option key={x.code} value={x.name}>{w(x.name)}</option>)}</select></Field>
            {findWilaya(sTo) && <CommunePicker code={findWilaya(sTo)!.code} value={sToCom} onChange={setSToCom} label={t("Commune d'arrivée")} optional />}</div>
        </div>
        <Field label={"🚚 " + t("Type de véhicule") + " (" + t("optionnel") + ")"}>
          <select className="select" value={sVeh} onChange={(e) => setSVeh(e.target.value)}><option value="">{t("Tout type de véhicule")}</option>{VEHICLE_TYPES.map((v) => <option key={v} value={v}>{t(v)}</option>)}</select>
        </Field>
        {sErr && <p className="text-sm font-bold text-rose-600">{sErr}</p>}
        <button type="submit" className="btn btn-primary w-full !py-3.5 text-base">🔎 {t("Rechercher un transporteur")}</button>
      </form>
    </div>
  );
}
