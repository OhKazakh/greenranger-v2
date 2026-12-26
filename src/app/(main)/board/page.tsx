"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/context/LangContext";
import { getBoard, type BoardRow } from "@/lib/api";

export default function BoardPage() {
  const { t } = useLang();
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getBoard().then(setRows).catch(() => setFailed(true));
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="heading text-xl font-bold mb-1">{t("board.title")}</h1>
      <p className="text-sm text-muted-foreground mb-1">{t("board.subtitle")}</p>
      <p className="text-xs text-muted-foreground mb-6">{t("board.how")}</p>
      {failed ? (
        <p className="text-sm text-muted-foreground">{t("locations.loadError")}</p>
      ) : rows === null ? (
        <p className="text-sm text-muted-foreground">{t("profile.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("board.empty")}</p>
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="w-6 text-muted-foreground">{i + 1}</span>
              <span className="flex-1 font-semibold">{r.name}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t(`board.badge.${r.badge}`)}</span>
              <span className="w-20 text-right text-muted-foreground">
                {r.score} {t("board.points")}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
