"use client";

import { Check, Minus } from "lucide-react";
import { useLang } from "@/context/LangContext";
import { PASSWORD_CHECKS } from "@/lib/password";
import { cn } from "@/lib/utils";

export function PasswordChecklist({ value }: { value: string }) {
  const { t } = useLang();
  const results = PASSWORD_CHECKS.map((c) => ({ key: c.key, ok: c.test(value) }));
  const met = results.filter((r) => r.ok).length;

  return (
    <div className="rounded-lg border border-border p-3 space-y-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {results.map((r, i) => (
          <div
            key={r.key}
            className={cn("h-1 flex-1 rounded-full", i < met ? (met === results.length ? "bg-accent" : "bg-yellow-400") : "bg-muted")}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("auth.rules.title")}</p>
      <ul className="space-y-1">
        {results.map((r) => (
          <li key={r.key} className={cn("flex items-center gap-1.5 text-xs", r.ok ? "text-foreground" : "text-muted-foreground")}>
            {r.ok ? <Check className="w-3 h-3 text-accent" /> : <Minus className="w-3 h-3" />}
            {t(`auth.rules.${r.key}` as const)}
          </li>
        ))}
      </ul>
    </div>
  );
}
