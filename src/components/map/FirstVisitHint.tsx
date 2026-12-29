"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useLang } from "@/context/LangContext";

const KEY = "gr-hint-seen";

// The app opens straight on the map, so a first-time visitor gets three lines on how to use it.
export function FirstVisitHint() {
  const { t } = useLang();
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return true; // storage blocked: do not nag on every load
    }
  });
  if (seen) return null;
  const close = () => {
    setSeen(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };
  return (
    <div className="mb-4 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{t("hint.title")}</p>
        <button type="button" onClick={close} aria-label={t("hint.close")} className="shrink-0 max-md:-m-3 max-md:flex max-md:size-11 max-md:items-center max-md:justify-center">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-muted-foreground">
        <li>{t("hint.step1")}</li>
        <li>{t("hint.step2")}</li>
        <li>{t("hint.step3")}</li>
      </ol>
    </div>
  );
}
