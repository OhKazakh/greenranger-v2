"use client";

import type { TKey } from "@/context/LangContext";
import { useLang } from "@/context/LangContext";

const SECTIONS = ["s1", "s2", "s3", "s4", "s5"] as const;

export default function PrivacyPage() {
  const { t } = useLang();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-8">
      <header className="space-y-2">
        <h1 className="heading text-2xl font-bold">{t("privacy.title")}</h1>
        <p className="text-xs text-muted-foreground font-mono">{t("privacy.updated")}</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">{t("privacy.intro")}</p>
      </header>

      {SECTIONS.map((s) => (
        <section key={s} className="space-y-2">
          <h2 className="heading text-lg font-semibold">{t(`privacy.${s}Title` as TKey)}</h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {t(`privacy.${s}Body` as TKey)}
          </p>
        </section>
      ))}
    </div>
  );
}
