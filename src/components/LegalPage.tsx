"use client";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import LangSwitch from "@/components/LangSwitch";
import ThemeSwitch from "@/components/ThemeSwitch";
import SupportContact from "@/components/SupportContact";
import { useI18n } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/config";

export type LegalSection = { h: string; p?: string[]; ul?: string[] };
export type LegalDoc = { title: string; updated: string; intro?: string; sections: LegalSection[] };

/** Page juridique publique (accessible sans compte), dans la langue choisie. */
export default function LegalPage({ docs, children }: { docs: Partial<Record<Lang, LegalDoc>> & { fr: LegalDoc }; children?: React.ReactNode }) {
  const { lang } = useI18n();
  const d = docs[lang] ?? (lang === "dz" ? docs.ar : undefined) ?? docs.fr;
  return (
    <div className="grad-soft min-h-screen px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex justify-end gap-2"><ThemeSwitch /><LangSwitch /></div>
        <Link href="/" className="mb-6 flex justify-center"><Logo size={44} /></Link>
        <article className="card space-y-5 p-6 leading-relaxed sm:p-10">
          <header>
            <h1 className="text-3xl font-extrabold">{d.title}</h1>
            <p className="mt-1 text-sm opacity-70">{d.updated}</p>
            {d.intro && <p className="mt-3">{d.intro}</p>}
          </header>
          {d.sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-lg font-extrabold">{s.h}</h2>
              {s.p?.map((x) => <p key={x} className="mt-2">{x}</p>)}
              {s.ul && <ul className="mt-2 list-disc space-y-1 ps-5">{s.ul.map((x) => <li key={x}>{x}</li>)}</ul>}
            </section>
          ))}
          {children}
          <div className="rounded-2xl bg-violet-50 p-4"><SupportContact /></div>
        </article>
        <p className="mt-6 text-center text-sm font-bold">
          <Link href="/conditions" className="text-brand-pink">{lang === "ar" || lang === "dz" ? "شروط الاستخدام" : lang === "en" ? "Terms of use" : "Conditions d'utilisation"}</Link> · <Link href="/confidentialite" className="text-brand-pink">{lang === "ar" || lang === "dz" ? "سياسة الخصوصية" : lang === "en" ? "Privacy policy" : "Confidentialité"}</Link> · <Link href="/suppression-compte" className="text-brand-pink">{lang === "ar" || lang === "dz" ? "حذف الحساب" : lang === "en" ? "Delete account" : "Supprimer mon compte"}</Link>
        </p>
      </div>
    </div>
  );
}
