"use client";

import { useEffect, useMemo, useState } from "react";
import { useLang } from "@/context/LangContext";
import { formatDistance } from "@/lib/geo";
import { gapBand, gapGrid, NO_DATA_KM, shareWithin, type GapGrid } from "@/lib/gaps";
import { getSeoulPoints } from "@/lib/seoul";
import { cn } from "@/lib/utils";
import type { Location } from "@/types";

const KINDS = ["clothes", "batteries"] as const;
// Near to far; the last band is "nothing within 2 km".
const BAND_FILL = ["#16a34a", "#84cc16", "#facc15", "#dc2626", "#64748b"];
const CELL_PX = 12;

export default function SeoulGapsPage() {
  const { t, lang } = useLang();
  const [points, setPoints] = useState<Location[] | null>(null);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("clothes");
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState<{ row: number; col: number; km: number } | null>(null);

  useEffect(() => {
    getSeoulPoints().then(setPoints).catch(() => setFailed(true));
  }, []);

  const grid: GapGrid | null = useMemo(
    () => (points ? gapGrid(points.filter((p) => p.materials.includes(kind))) : null),
    [points, kind]
  );
  const labels = [t("gaps.band0"), t("gaps.band1"), t("gaps.band2"), t("gaps.band3"), t("gaps.band4")];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="heading text-xl font-bold mb-1">{t("gaps.title")}</h1>
      <p className="text-sm text-muted-foreground mb-1">{t("gaps.subtitle")}</p>
      <p className="text-xs text-muted-foreground mb-5">{t("gaps.caveat")}</p>

      <div className="flex gap-2 mb-4">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={cn(
              "rounded-full border px-3 py-1 text-sm font-medium",
              kind === k ? "border-accent bg-accent/10" : "border-border"
            )}
          >
            {t(`gaps.kind.${k}`)}
          </button>
        ))}
      </div>

      {failed ? (
        <p className="text-sm text-muted-foreground">{t("locations.loadError")}</p>
      ) : !grid ? (
        <p className="text-sm text-muted-foreground">{t("profile.loading")}</p>
      ) : (
        <>
          <p className="text-sm mb-3">
            {t("gaps.share").replace("{pct}", String(Math.round(shareWithin(grid, 1) * 100)))}
          </p>
          <svg
            role="img"
            aria-label={t("gaps.title")}
            viewBox={`0 0 ${grid.cols * CELL_PX} ${grid.rows * CELL_PX}`}
            className="w-full max-w-2xl rounded-lg border border-border"
          >
            {grid.cells.map((c) => (
              <rect
                key={`${c.row}-${c.col}`}
                x={c.col * CELL_PX}
                y={c.row * CELL_PX}
                width={CELL_PX}
                height={CELL_PX}
                fill={BAND_FILL[gapBand(c.km)]}
                fillOpacity={c.km > NO_DATA_KM ? 0.25 : 0.75}
                stroke={sel?.row === c.row && sel?.col === c.col ? "#fff" : undefined}
                strokeWidth={2}
                onMouseEnter={() => setSel(c)}
                onClick={() => setSel(c)}
              >
                <title>{Number.isFinite(c.km) ? formatDistance(c.km, lang) : t("gaps.band4")}</title>
              </rect>
            ))}
          </svg>
          <p className="mt-2 text-sm min-h-5" aria-live="polite">
            {sel
              ? t("gaps.here").replace("{d}", Number.isFinite(sel.km) ? formatDistance(sel.km, lang) : t("gaps.band4"))
              : t("gaps.tap")}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {labels.map((label, i) => (
              <li key={label} className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: BAND_FILL[i] }} />
                {label}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
