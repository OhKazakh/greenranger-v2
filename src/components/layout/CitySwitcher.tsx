"use client";

import { usePathname } from "next/navigation";
import { useLang } from "@/context/LangContext";
import { setCity, useCity } from "@/context/useCity";
import { CITY_IDS, type City } from "@/lib/cities";

export function CitySwitcher() {
  const { t } = useLang();
  const city = useCity();
  const pathname = usePathname();

  const change = (next: City) => {
    setCity(next);
    // map filters live in the URL and would leave the new city's map empty;
    // a full load, because the remounted map writes its old params back
    if (pathname === "/map" && window.location.search) window.location.replace("/map");
  };

  return (
    <select
      value={city}
      onChange={(e) => change(e.target.value as City)}
      aria-label={t("city.label")}
      className="phone-press h-11 md:h-8 rounded-lg bg-muted px-2 text-base md:text-xs font-semibold text-foreground"
    >
      {CITY_IDS.map((id) => (
        <option key={id} value={id}>
          {t(`city.${id}`)}
        </option>
      ))}
    </select>
  );
}
