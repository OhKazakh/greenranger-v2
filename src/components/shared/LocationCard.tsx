import Link from "next/link";
import { MapPin, Clock, CheckCircle2, Navigation } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useLang } from "@/context/LangContext";
import { MATERIALS } from "@/lib/constants";
import { weekdaysText } from "@/lib/hours";
import { formatDistance } from "@/lib/geo";
import type { Location } from "@/types";
import { cn } from "@/lib/utils";

interface LocationCardProps {
  location: Location;
  /** Distance from the user in km — shows a badge when provided */
  distanceKm?: number | null;
}

export function LocationCard({ location, distanceKm = null }: LocationCardProps) {
  const { lang, t } = useLang();
  const isHub = location.category === "hub";
  const weekdays = location.schedule?.weekdays;

  return (
    <Card className="phone-press group relative transition-colors hover:bg-muted has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring">
      <CardContent className="flex h-full flex-col gap-3">
        <div className="flex items-center justify-between gap-2 text-[13px] md:text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-2">
            {/* Same shape and colour as the pin on the map */}
            <span
              aria-hidden="true"
              className={cn("h-2.5 w-2.5 shrink-0", isHub ? "rounded-[3px]" : "rounded-full")}
              style={{ background: isHub ? "var(--pin-hub)" : "var(--pin-kiosk)" }}
            />
            {isHub ? t("location.hub") : t("location.kiosk")}
            {location.verified && (
              <CheckCircle2 className="h-3.5 w-3.5 text-accent" aria-label={t("location.verified")} />
            )}
          </span>
          {distanceKm != null && (
            <span className="flex items-center gap-1 font-semibold text-accent">
              <Navigation className="h-3 w-3" />
              {formatDistance(distanceKm, lang)}
            </span>
          )}
        </div>

        <h2 className="heading text-lg leading-tight text-foreground">
          {/* The link's ::after covers the card, so the whole card opens the point */}
          <Link
            href={`/locations/${location.slug}`}
            className="transition-colors after:absolute after:inset-0 group-hover:text-accent focus-visible:outline-none"
          >
            {location.name[lang]}
          </Link>
        </h2>

        <div className="space-y-1 text-[13px] md:text-xs text-muted-foreground">
          <p className="flex items-start gap-1.5">
            <MapPin className="mt-px h-3.5 w-3.5 shrink-0" />
            {location.address[lang]}
          </p>
          {weekdays && (
            <p className="flex items-start gap-1.5">
              <Clock className="mt-px h-3.5 w-3.5 shrink-0" />
              {t("location.weekdays")}: {weekdaysText(weekdays, lang, t)}
            </p>
          )}
        </div>

        <p className="mt-auto text-sm text-foreground">
          {location.materials.map((m) => MATERIALS[m]?.label[lang]).filter(Boolean).join(", ")}
        </p>
      </CardContent>
    </Card>
  );
}
