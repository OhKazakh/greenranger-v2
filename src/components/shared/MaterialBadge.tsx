import { MATERIALS } from "@/lib/constants";
import { MaterialIcon } from "@/components/shared/MaterialIcon";
import type { MaterialType } from "@/types";
import { useLang } from "@/context/LangContext";

export function MaterialBadge({ material }: { material: MaterialType }) {
  const { lang } = useLang();
  const meta = MATERIALS[material];
  if (!meta) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[13px] md:text-xs font-medium text-foreground">
      <MaterialIcon material={material} size={12} />
      {meta.label[lang]}
    </span>
  );
}
