"use client";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useDropAlign } from "@/lib/useDropAlign";
import { THEMES, THEME_KEY, isTheme, type ThemeCode } from "@/lib/theme";

function apply(code: ThemeCode) {
  const el = document.documentElement;
  if (code === "light") el.removeAttribute("data-theme"); else el.setAttribute("data-theme", code);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", THEMES.find((x) => x.code === code)!.bg);
}

/** Choix de la couleur de l'application : blanc (défaut) · sombre · bleu nuit. */
export default function ThemeSwitch() {
  const { t } = useI18n();
  const [cur, setCur] = useState<ThemeCode>("light");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const side = useDropAlign(ref, open, 192);

  useEffect(() => {
    try { const v = localStorage.getItem(THEME_KEY); if (isTheme(v)) setCur(v); } catch { /* stockage indisponible */ }
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(code: ThemeCode) {
    setCur(code); setOpen(false); apply(code);
    try { localStorage.setItem(THEME_KEY, code); } catch { /* ignoré */ }
  }
  const now = THEMES.find((x) => x.code === cur)!;

  return (
    <div ref={ref} className="relative" dir="ltr">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={t("Couleur de l'application")}
        className="flex items-center gap-1 rounded-xl border border-violet-200 bg-white px-2 py-1.5 text-xs font-bold text-ink transition hover:border-brand-violet sm:px-3 sm:text-sm">
        <span aria-hidden>🎨</span><span aria-hidden className="hidden sm:inline">{now.icon}</span>
      </button>
      {open && (
        <ul role="listbox" className={`absolute ${side === "right" ? "right-0" : "left-0"} z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-violet-100 bg-white py-1 shadow-xl`}>
          {THEMES.map((x) => (
            <li key={x.code}>
              <button type="button" role="option" aria-selected={x.code === cur} onClick={() => pick(x.code)}
                className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-bold hover:bg-violet-50 ${x.code === cur ? "text-brand-pink" : "text-ink"}`}>
                <span className="h-5 w-5 shrink-0 rounded-full border border-slate-300" style={{ background: x.bg }} aria-hidden />
                <span className="flex-1 text-start">{t(x.label)}</span>{x.code === cur && <span>✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
