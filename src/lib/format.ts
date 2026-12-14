/** Prix libre : aucun minimum métier (petits colis en moto possibles). */
export const MIN_PRICE = 1;

/** Commission Flixi, payée par le transporteur : 12 % (< 5000 DA), 10 % (5000–8000 DA), 8 % (> 8000 DA). */
export const commissionRate = (price: number) => (price < 5000 ? 0.12 : price <= 8000 ? 0.1 : price < 50000 ? 0.08 : 0.05);
/** RÈGLE : le client paie UNIQUEMENT le prix convenu (= « à encaisser » du transporteur). La commission est à verser séparément ; net = prix − commission. Ne jamais ajouter la commission au prix. */
export const commissionFor = (price: number) => Math.round(price * commissionRate(price));

export const da = (n: number | null | undefined) =>
  // espace insécable (U+00A0) : en arabe / darija « 13 000 » reste un seul nombre lisible dans le bon sens
  `${Number(n ?? 0).toLocaleString("fr-FR").replace(/[\u202f\u00a0 ]/g, "\u00a0")}\u00a0DA`;

export const dateFr = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("fr-DZ", { day: "2-digit", month: "short", year: "numeric" }) : "-";

export const dateTimeFr = (d?: string | null) =>
  d ? new Date(d).toLocaleString("fr-DZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  open: { label: "Ouverte aux offres", tone: "bg-amber-100 text-amber-800" },
  matched: { label: "Conclue", tone: "bg-emerald-100 text-emerald-800" },
  in_transit: { label: "En route", tone: "bg-sky-100 text-sky-800" },
  delivered: { label: "Livrée", tone: "bg-violet-100 text-violet-800" },
  cancelled: { label: "Annulée", tone: "bg-slate-200 text-slate-600" },
  expired: { label: "Expirée", tone: "bg-slate-200 text-slate-600" },
};

export const GOODS_TYPES = [
  "Colis / Cartons", "Meubles", "Électroménager", "Matériaux de construction", "Produits alimentaires",
  "Marchandises en gros", "Palettes", "Véhicule / Moto", "Produits agricoles", "Équipements industriels", "Autre",
];

/** Véhicules COMMERCIAUX uniquement (pas de voiture normale : berline, citadine…). */
export const VEHICLE_TYPES = [
  "Moto / Scooter", "Camionnette (Doblo, Berlingo, Kangoo…)", "Fourgon (Master, Sprinter…)", "Camion léger (3-5 t)", "Camion (10 t)",
  "Plateau / Benne", "Camion frigorifique", "Semi-remorque", "Porte-char", "Dépanneuse (dépannage)", "Autre",
];

/** Catégorie d'un véhicule : une demande n'est montrée qu'aux transporteurs de la même catégorie (miroir de flixi_vehicle_cat en base). */
export const vehicleCategory = (v?: string | null) => {
  if (!v || !v.trim()) return "any";
  if (/moto|scooter/i.test(v)) return "moto";
  if (/camionnette|utilitaire|doblo|kangoo|berlingo|fourgon|master|sprinter|jumpy|partner/i.test(v)) return "utilitaire";
  if (/semi|porte-char/i.test(v)) return "lourd";
  if (/camion|plateau|benne|frigo/i.test(v)) return "camion";
  if (/panneuse/i.test(v)) return "depannage";
  if (/voiture/i.test(v)) return "voiture";
  return "any";
};
export const vehicleOk = (driverV?: string | null, wantedV?: string | null) => {
  const w = vehicleCategory(wantedV), d = vehicleCategory(driverV);
  return w === "any" || d === "any" || w === d;
};

export const PAY_METHODS: Record<string, string> = {
  edahabia: "Edahabia", cib: "CIB", visa: "Visa", mastercard: "Mastercard", especes: "Espèces",
};

/** Nettoie un numéro algérien pour les liens tel:/wa.me */
export const phoneDigits = (p: string) => p.replace(/[^\d+]/g, "");
export const validPhoneDZ = (p: string) => /^(?:\+213|00213|0)[5-7]\d{8}$/.test(p.replace(/[\s.-]/g, ""));

/** Itinéraire Google Maps vers un point (ouvre l'application Maps sur téléphone). */
export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

/** Algérie = UTC+1 toute l'année */
export const departDate = (d: string, t: string) => new Date(`${d}T${t.length === 5 ? t : t.slice(0, 5)}:00+01:00`);

/** Départ : au moins 10 minutes à l'avance ; moins de 2 h = commande URGENTE (visible en priorité par les transporteurs). */
export function auctionPreview(d: string, t: string) {
  if (!d || !t) return null;
  const dep = departDate(d, t).getTime();
  if (Number.isNaN(dep)) return null;
  const left = dep - Date.now();
  return { dep: new Date(dep), ok: left >= 10 * 60 * 1000, urgent: left < 2 * 3600 * 1000 };
}

export const AUCTION_HOURS = [1, 3, 6, 12, 24, 48];
export const CANCEL_FREE_HOURS = 24;
export const hoursUntil = (d?: string | null, t?: string | null) => (d && t ? (departDate(d, t).getTime() - Date.now()) / 3600000 : Infinity);

/** Frais d'annulation (le client annule, le transporteur choisit de les appliquer) : 5 % du prix sous 10 000 DA, 1 000 DA fixes à partir de 10 000 DA. Versés au transporteur. */
export const cancelFee = (price: number) => (price < 10000 ? Math.round(price * 0.05) : 1000);

/** Volume en m³ à partir de longueur × largeur × hauteur (cm), ou null si une dimension manque. */
export const volumeM3 = (l?: number | null, w?: number | null, h?: number | null) => (l && w && h ? (l * w * h) / 1_000_000 : null);
export const fmtVolume = (v: number | null) => (v == null ? null : `${v < 0.1 ? v.toFixed(3) : v.toFixed(2)} m³`.replace(".", ","));
