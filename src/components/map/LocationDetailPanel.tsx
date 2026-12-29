"use client";

import { X, MapPin, Clock, Phone, Globe, CheckCircle2, Image as ImageIcon, ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import { useIsPhone } from "@/lib/useIsPhone";
import { ButtonLink } from "@/components/ui/button-link";
import { Separator } from "@/components/ui/separator";
import { MaterialBadge } from "@/components/shared/MaterialBadge";
import { useLang } from "@/context/LangContext";
import { weekdaysText } from "@/lib/hours";
import { cn, wikimediaFilePage } from "@/lib/utils";
import type { Location } from "@/types";

interface LocationDetailPanelProps {
  location: Location | null;
  onClose: () => void;
}

// Matches slide-down in globals.css.
const EXIT_DURATION_MS = 220;

export function LocationDetailPanel({ location, onClose }: LocationDetailPanelProps) {
  const { lang, t } = useLang();
  const isPhone = useIsPhone();
  const [photosOpen, setPhotosOpen] = useState(false);

  const [shown, setShown] = useState<Location | null>(location);

  // Opening / switching → show immediately (and any pending exit is cancelled below)
  if (location && location !== shown) setShown(location);
  // location is null but a copy is still shown → the exit animation is running
  const isExiting = !location && !!shown;

  useEffect(() => {
    if (location || isPhone) return;
    const timer = setTimeout(() => setShown(null), EXIT_DURATION_MS);
    return () => clearTimeout(timer);
  }, [location, isPhone]);

  const handleClose = () => {
    if (!isExiting) onClose();
  };

  if (!shown) return null;

  const isHub = shown.category === "hub";
  const dotColor = isHub ? "var(--pin-hub)" : "var(--pin-kiosk)";
  const hasPhotos = shown.photos.length > 0;

  const header = (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-1">
        <span
          className={cn(
            "text-[13px] md:text-xs font-semibold",
            isHub ? "text-primary" : "text-accent"
          )}
        >
          {isHub ? t("location.hub") : t("location.kiosk")}
        </span>
        {shown.verified && (
          <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
        )}
      </div>
      <h2 className="heading text-base font-bold leading-tight text-foreground">
        {shown.name[lang]}
      </h2>
    </div>
  );
  const body = (
    <div className="space-y-4">
      {/* Address */}
      <div className="flex items-start gap-2">
        <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-sm text-foreground">{shown.address[lang]}</p>
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground leading-relaxed">
        {shown.description[lang]}
      </p>

      <div>
        <p className="text-[13px] md:text-xs font-semibold text-muted-foreground mb-2">
          {t("location.materials")}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {shown.materials.map((m) => (
            <MaterialBadge key={m} material={m} />
          ))}
        </div>
      </div>

      {/* Schedule */}
      {shown.schedule && (
        <div>
          <p className="text-[13px] md:text-xs font-semibold text-muted-foreground mb-2">
            {t("location.schedule")}
          </p>
          <div className="space-y-1">
            {shown.schedule.weekdays && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{t("location.weekdays")}:</span>
                <span className="font-medium">{weekdaysText(shown.schedule.weekdays, lang, t)}</span>
              </div>
            )}
            {shown.schedule.saturday && (
              <div className="flex items-center gap-2 text-sm ml-5">
                <span className="text-muted-foreground">{t("location.saturday")}:</span>
                <span className="font-medium">{shown.schedule.saturday}</span>
              </div>
            )}
            {shown.schedule.sunday ? (
              <div className="flex items-center gap-2 text-sm ml-5">
                <span className="text-muted-foreground">{t("location.sunday")}:</span>
                <span className="font-medium">{shown.schedule.sunday}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm ml-5">
                <span className="text-muted-foreground">{t("location.sunday")}:</span>
                <span className="font-medium text-destructive">{t("location.closed")}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {(shown.phone || shown.website) && (
        <div className="space-y-1.5">
          {shown.phone && (
            <a
              href={`tel:${shown.phone}`}
              className="phone-press min-h-11 md:min-h-0 flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Phone className="w-3.5 h-3.5" />
              {shown.phone}
            </a>
          )}
          {shown.website && (
            <a
              href={shown.website}
              target="_blank"
              rel="noopener noreferrer"
              className="phone-press min-h-11 md:min-h-0 flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Globe className="w-3.5 h-3.5" />
              {t("common.openWebsite")}
            </a>
          )}
        </div>
      )}

      {/* Photos toggle */}
      <div>
        <button
          onClick={() => setPhotosOpen(!photosOpen)}
          disabled={!hasPhotos}
          aria-expanded={photosOpen && hasPhotos}
          className={cn(
            "phone-press min-h-11 md:min-h-0 flex items-center gap-2 text-sm font-medium transition-colors",
            hasPhotos
              ? "text-accent hover:text-accent/80"
              : "text-muted-foreground cursor-not-allowed"
          )}
        >
          <ImageIcon className="w-4 h-4" />
          {t("location.photos")}
          {hasPhotos && (
            <>
              <span className="text-[13px] md:text-xs bg-muted px-1.5 py-0.5 rounded-full">
                {shown.photos.length}
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform",
                  photosOpen && "rotate-180"
                )}
              />
            </>
          )}
          {!hasPhotos && (
            <span className="text-[13px] md:text-xs">({t("location.noPhotos")})</span>
          )}
        </button>

        {photosOpen && hasPhotos && (
          <>
            <div className="mt-2 grid grid-cols-2 gap-2 unroll">
              {shown.photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`${shown.name[lang]} — ${t("location.photoAlt")} ${i + 1}`}
                  className="w-full h-24 object-cover rounded-lg"
                />
              ))}
            </div>
            {(() => {
              const wiki = shown.photos.map(wikimediaFilePage).find(Boolean);
              return wiki ? (
                <a
                  href={wiki}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="phone-press min-h-11 md:min-h-0 flex items-center md:block text-[13px] md:text-[11px] text-muted-foreground hover:text-accent mt-1.5"
                >
                  {t("location.photoCredit")}
                </a>
              ) : null;
            })()}
          </>
        )}
      </div>
    </div>
  );
  const footer = (
    <ButtonLink href={`/locations/${shown.slug}`} className="phone-press min-h-12 md:min-h-0 w-full text-sm md:text-[0.8rem] md:leading-normal" size="sm">
      {t("location.viewDetail")}
    </ButtonLink>
  );

  if (isPhone) return (
    <MobileSheet
      open={!!location}
      onClose={handleClose}
      title={shown.name[lang]}
      hideTitle
      header={header}
      accentColor={dotColor}
      footer={footer}
      onOpenChangeComplete={(open) => { if (!open) setShown(null); }}
    >
      {body}
    </MobileSheet>
  );

  return (
    <div className={cn(
      "absolute top-4 right-4 bottom-4 left-auto w-80 rounded-xl z-40 bg-background border border-border shadow-2xl flex flex-col overflow-hidden",
      isExiting ? "slide-down" : "slide-up"
    )}>
      <div className="h-1 w-full shrink-0" style={{ backgroundColor: dotColor }} />
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 shrink-0">
        {header}
        <button onClick={handleClose}
          className="shrink-0 flex items-center justify-center w-11 h-11 -m-2 rounded-lg hover:bg-muted transition-colors"
          aria-label={t("common.close")}>
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
      <Separator />
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{body}</div>
      <div className="px-4 pb-4 pt-3 shrink-0 border-t border-border">{footer}</div>
    </div>
  );
}
