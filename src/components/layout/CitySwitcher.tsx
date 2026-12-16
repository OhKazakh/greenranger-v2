"use client";

import { useLang } from "@/context/LangContext";
import { setCity, useCity } from "@/context/useCity";
import { CITY_IDS, type City } from "@/lib/cities";

export function CitySwitcher() {
  const { t } = useLang();
  const city = useCity();

  return (
    <select
      value={city}
      onChange={(e) => setCity(e.target.value as City)}
      aria-label={t("city.label")}
      className="h-8 rounded-lg bg-muted px-2 text-xs font-semibold text-foreground"
    >
      {CITY_IDS.map((id) => (
        <option key={id} value={id}>
          {t(`city.${id}`)}
        </option>
      ))}
    </select>
  );
}
