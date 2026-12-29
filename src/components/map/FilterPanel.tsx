"use client";

import { useLang } from "@/context/LangContext";
import { MATERIALS, ALL_MATERIALS } from "@/lib/constants";
import { MaterialIcon } from "@/components/shared/MaterialIcon";
import type { MaterialType, LocationCategory } from "@/types";
import { cn } from "@/lib/utils";

interface FilterPanelProps {
  selectedMaterials: MaterialType[];
  selectedCategory: LocationCategory | "all";
  onMaterialsChange: (materials: MaterialType[]) => void;
  onCategoryChange: (category: LocationCategory | "all") => void;
}

export function FilterPanel({
  selectedMaterials,
  selectedCategory,
  onMaterialsChange,
  onCategoryChange,
}: FilterPanelProps) {
  const { t, lang } = useLang();

  const toggleMaterial = (m: MaterialType) => {
    if (selectedMaterials.includes(m)) {
      onMaterialsChange(selectedMaterials.filter((x) => x !== m));
    } else {
      onMaterialsChange([...selectedMaterials, m]);
    }
  };

  const CATEGORIES: {
    value: LocationCategory | "all";
    labelKey: "map.categoryAll" | "map.categoryHub" | "map.categoryKiosk";
  }[] = [
    { value: "all", labelKey: "map.categoryAll" },
    { value: "hub", labelKey: "map.categoryHub" },
    { value: "kiosk", labelKey: "map.categoryKiosk" },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Category tabs */}
      <div>
        <p className="heading text-sm text-foreground mb-2">
          {t("map.categoryLabel")}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 md:flex md:flex-col md:gap-0.5 md:rounded-none md:bg-transparent md:p-0">
          {CATEGORIES.map(({ value, labelKey }) => (
            <button
              key={value}
              onClick={() => onCategoryChange(value)}
              aria-pressed={selectedCategory === value}
              className={cn(
                "phone-press min-h-11 md:min-h-0 text-center md:text-left text-sm md:text-[12.5px] md:leading-normal px-2.5 py-1.5 rounded-lg transition-colors duration-150 font-medium",
                selectedCategory === value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="flex flex-col md:flex-row justify-center md:justify-start items-center gap-1 md:gap-2 [overflow-wrap:anywhere] md:[overflow-wrap:normal]">
                {value !== "all" && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-2.5 h-2.5 shrink-0 ring-1 ring-white/70",
                      value === "hub" ? "rounded-[3px]" : "rounded-full"
                    )}
                    style={{ background: value === "hub" ? "var(--pin-hub)" : "var(--pin-kiosk)" }}
                  />
                )}
                {t(labelKey)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Material filters: none picked means everything is shown */}
      <div>
        <div className="flex items-center justify-between min-h-11 md:min-h-0 md:mb-2">
          <p className="heading text-sm text-foreground">{t("map.filterTitle")}</p>
          {selectedMaterials.length > 0 && (
            <button
              onClick={() => onMaterialsChange([])}
              className="phone-press min-h-11 md:min-h-0 text-sm md:text-xs font-medium text-accent hover:underline"
            >
              {t("map.filterClearAll")}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_MATERIALS.map((m) => {
            const selected = selectedMaterials.includes(m);
            return (
              <button
                key={m}
                aria-pressed={selected}
                onClick={() => toggleMaterial(m)}
                className={cn(
                  "phone-press flex items-center gap-1.5 rounded-lg px-2.5 min-h-11 md:min-h-8 text-sm md:text-[13px] md:leading-normal font-medium transition-colors duration-150",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground hover:bg-border"
                )}
              >
                <MaterialIcon material={m} size={14} />
                {MATERIALS[m].label[lang]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
