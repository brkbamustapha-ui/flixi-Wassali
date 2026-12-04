export const THEMES = [
  { code: "light", label: "Blanc", icon: "☀️", bg: "#ffffff", fg: "#0a0a0a" },
  { code: "dark", label: "Sombre", icon: "🌙", bg: "#0b0b0f", fg: "#ffffff" },
  { code: "night", label: "Bleu nuit", icon: "🌌", bg: "#0a1233", fg: "#ffffff" },
] as const;
export type ThemeCode = (typeof THEMES)[number]["code"];
export const THEME_KEY = "flixi-theme";
export const isTheme = (v: unknown): v is ThemeCode => THEMES.some((x) => x.code === v);

/** Exécuté avant l'affichage : applique le thème enregistré (évite le flash blanc). */
export const themeBootScript = `try{var v=localStorage.getItem("${THEME_KEY}");if(v==="dark"||v==="night")document.documentElement.setAttribute("data-theme",v)}catch(e){}`;
