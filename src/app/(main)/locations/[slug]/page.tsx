"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import {
  MapPin, Clock, Phone, Globe, ArrowLeft,
  CheckCircle2, Image as ImageIcon, ChevronDown, Share2, Flag
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { MaterialBadge } from "@/components/shared/MaterialBadge";
import { useLang } from "@/context/LangContext";
import { weekdaysText } from "@/lib/hours";
import { getLocationBySlug } from "@/lib/api";
import { setCity } from "@/context/useCity";
import { cityOf } from "@/lib/cities";
import { isSeoulSlug } from "@/lib/seoul";
import { wikimediaFilePage } from "@/lib/utils";
import type { Location } from "@/types";
import dynamic from "next/dynamic";
import { ReviewSection } from "@/components/shared/ReviewSection";
import { PointTrust } from "@/components/shared/PointTrust";

// Mini-map: we keep this as a plain import because the detail page
// is already "use client", so Leaflet won't run on the server here.
// However we still lazy-load it for code-splitting.
const MiniMap = dynamic(() => import("@/components/map/MiniMap"), { ssr: false });

// The share sheet where the browser has one, otherwise the link goes to the clipboard.
async function share(title: string, copiedMessage: string) {
  const url = window.location.href;
  try {
    if (navigator.share) await navigator.share({ title, url });
    else {
      await navigator.clipboard.writeText(url);
      toast.success(copiedMessage);
    }
  } catch {
    // the person closed the share sheet, or the clipboard is blocked: nothing to undo
  }
}

function DetailSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export default function LocationDetailPage() {
  const params = useParams<{ slug: string }>();
  const { lang, t } = useLang();
  const [location, setLocation] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // A different slug starts a fresh load (state reset during render, not in an effect).
  const [loadedSlug, setLoadedSlug] = useState(params.slug);
  if (loadedSlug !== params.slug) {
    setLoadedSlug(params.slug);
    setIsLoading(true);
    setLoadFailed(false);
  }

  const fetchLocation = useCallback(() => {
    if (!params.slug) return;
    getLocationBySlug(params.slug)
      .then(setLocation)
      .catch(() => setLoadFailed(true))
      .finally(() => setIsLoading(false));
  }, [params.slug]);

  const load = () => {
    setIsLoading(true);
    setLoadFailed(false);
    fetchLocation();
  };

  useEffect(() => { fetchLocation(); }, [fetchLocation]);

  if (isLoading) return <DetailSkeleton />;

  if (loadFailed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-3">{t("locations.loadError")}</p>
        <button onClick={load} className="text-sm text-accent hover:underline font-medium">
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (!location) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">{t("location.notFound")}</p>
        <ButtonLink href="/locations" variant="outline">{t("location.backToList")}</ButtonLink>
      </div>
    );
  }

  const hasPhotos = location.photos.length > 0;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      {/* Back link */}
      <Link
        href="/locations"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {t("location.backToList")}
      </Link>

      {/* Category + verified */}
      <div className="flex items-center gap-2 mb-2">
        <span
          className={`text-xs font-semibold ${
            location.category === "hub" ? "text-primary" : "text-accent"
          }`}
        >
          {location.category === "hub" ? t("location.hub") : t("location.kiosk")}
        </span>
        {location.verified && (
          <span className="flex items-center gap-1 text-xs text-accent">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {t("location.verified")}
          </span>
        )}
      </div>

      {/* Name */}
      <h1 className="heading text-2xl font-bold text-foreground mb-4">
        {location.name[lang]}
      </h1>

      {/* Description */}
      <p className="text-base text-muted-foreground leading-relaxed mb-6">
        {location.description[lang]}
      </p>

      <Separator className="mb-6" />

      {/* Info grid */}
      <div className="space-y-4 mb-6">
        {/* Address */}
        <div className="flex items-start gap-3">
          <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">{t("location.address")}</p>
            <p className="text-sm font-medium">{location.address[lang]}</p>
          </div>
        </div>

        {/* Schedule */}
        {location.schedule && (
          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground mb-1">{t("location.schedule")}</p>
              <div className="space-y-0.5 text-sm">
                {location.schedule.weekdays && (
                  <p>
                    <span className="text-muted-foreground">{t("location.weekdays")}: </span>
                    <span className="font-medium">{weekdaysText(location.schedule.weekdays, lang, t)}</span>
                  </p>
                )}
                {location.schedule.saturday && (
                  <p>
                    <span className="text-muted-foreground">{t("location.saturday")}: </span>
                    <span className="font-medium">{location.schedule.saturday}</span>
                  </p>
                )}
                <p>
                  <span className="text-muted-foreground">{t("location.sunday")}: </span>
                  <span className={location.schedule.sunday ? "font-medium" : "text-destructive font-medium"}>
                    {location.schedule.sunday ?? t("location.closed")}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Phone */}
        {location.phone && (
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">{t("location.phone")}</p>
              <a href={`tel:${location.phone}`} className="text-sm font-medium text-accent hover:underline">
                {location.phone}
              </a>
            </div>
          </div>
        )}

        {/* Website */}
        {location.website && (
          <div className="flex items-center gap-3">
            <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">{t("location.website")}</p>
              <a
                href={location.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-accent hover:underline"
              >
                {location.website.replace(/^https?:\/\//, "")}
              </a>
            </div>
          </div>
        )}
      </div>

      <Separator className="mb-6" />

      <div className="mb-6">
        <h2 className="heading text-sm font-bold text-foreground mb-3">
          {t("location.materials")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {location.materials.map((m) => (
            <MaterialBadge key={m} material={m} />
          ))}
        </div>
      </div>

      <div className="mb-6">
        <button
          onClick={() => setPhotosOpen(!photosOpen)}
          disabled={!hasPhotos}
          aria-expanded={photosOpen && hasPhotos}
          className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ImageIcon className="w-4 h-4" />
          {t("location.photos")}
          {hasPhotos && (
            <>
              <span className="bg-muted text-muted-foreground text-xs px-1.5 py-0.5 rounded-full">
                {location.photos.length}
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform ${photosOpen ? "rotate-180" : ""}`} />
            </>
          )}
          {!hasPhotos && (
            <span className="text-xs text-muted-foreground font-normal">({t("location.noPhotos")})</span>
          )}
        </button>

        {photosOpen && hasPhotos && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 unroll">
              {location.photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`${location.name[lang]} — ${t("location.photoAlt")} ${i + 1}`}
                  className="w-full h-32 object-cover rounded-xl"
                />
              ))}
            </div>
            {(() => {
              const wiki = location.photos.map(wikimediaFilePage).find(Boolean);
              return wiki ? (
                <a
                  href={wiki}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-[11px] text-muted-foreground hover:text-accent mt-1.5"
                >
                  {t("location.photoCredit")}
                </a>
              ) : null;
            })()}
          </>
        )}
      </div>

      <Separator className="mb-6" />

      {/* Mini map */}
      <div className="mb-6">
        <h2 className="heading text-sm font-bold text-foreground mb-3">
          {t("map.onMap")}
        </h2>
        <div className="h-48 rounded-xl overflow-hidden border border-border">
          <MiniMap position={location.position} name={location.name[lang]} category={location.category} />
        </div>
      </div>

      {/* Reviews live in the database, which the Seoul open-data points are not in. */}
      {!isSeoulSlug(location.slug) && (
        <>
          <Separator className="mb-6" />
          <div className="mb-6">
            <PointTrust slug={location.slug} lastConfirmedAt={location.lastConfirmedAt} />
          </div>
          <div className="mb-6">
            <ReviewSection slug={location.slug} />
          </div>
        </>
      )}

      <ButtonLink href={`/map?focus=${location.slug}`} className="w-full" onClick={() => setCity(cityOf(location.position))}>{t("location.viewOnMap")}</ButtonLink>

      <div className="mt-3 flex gap-2 text-sm">
        <button
          onClick={() => share(location.name[lang], t("location.linkCopied"))}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 hover:bg-muted"
        >
          <Share2 className="h-4 w-4" />
          {t("location.share")}
        </button>
        {isSeoulSlug(location.slug) && (
          <a
            href={`mailto:danbaluanov@gmail.com?subject=${encodeURIComponent(`GreenRanger: ${location.name.en}`)}&body=${encodeURIComponent(`${window.location.href}\n\n`)}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 hover:bg-muted"
          >
            <Flag className="h-4 w-4" />
            {t("location.report")}
          </a>
        )}
      </div>
    </div>
  );
}
