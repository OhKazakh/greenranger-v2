"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { GoogleMap, useJsApiLoader, Marker, MarkerClusterer, OverlayView } from "@react-google-maps/api";
import { useTheme } from "next-themes";
import { Camera, Search, X } from "lucide-react";
import { toast } from "sonner";

import { LocationDetailPanel } from "@/components/map/LocationDetailPanel";
import { FilterPanel } from "@/components/map/FilterPanel";
import { MapControls } from "@/components/map/MapControls";
import { NearestPanel } from "@/components/map/NearestPanel";
import { FirstVisitHint } from "@/components/map/FirstVisitHint";
import { TripPlanner } from "@/components/map/TripPlanner";
import { WhatIsThis } from "@/components/map/WhatIsThis";
import { useLang } from "@/context/LangContext";
import { setCity, useCity } from "@/context/useCity";
import { CITIES, insideCity, cityOf } from "@/lib/cities";
import { isSeoulSlug } from "@/lib/seoul";
import {
  MARKER_COLORS,
  MAP_STYLE_LIGHT,
  MAP_STYLE_DARK,
  ALL_MATERIALS,
} from "@/lib/constants";
import { getLocationBySlug, getLocations } from "@/lib/api";
import { nearestOpenFirst, photoTarget } from "@/lib/geo";
import { pinIconUrl, pinSize } from "@/lib/pins";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import { Button } from "@/components/ui/button";
import { LocationHelp } from "@/components/map/LocationHelp";
import { locate, LocateError, type LocateReason } from "@/lib/locate";
import type { LatLng, Location, MaterialType, LocationCategory } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsPhone } from "@/lib/useIsPhone";

// Visual only — MarkerClusterer draws the count on top via its text styling.
function clusterIconUrl(): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 60 60">
      <circle cx="30" cy="30" r="28" fill="${MARKER_COLORS.cluster}" fill-opacity="0.18"/>
      <circle cx="30" cy="30" r="22" fill="${MARKER_COLORS.cluster}"/>
      <circle cx="30" cy="30" r="22" fill="none" stroke="white" stroke-width="2.5"/>
    </svg>
  `;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

const LIBRARIES: ("places")[] = [];
const NEAREST_COUNT = 3;

export default function MapContainer() {
  const { t, lang } = useLang();
  const city = useCity();
  const isPhone = useIsPhone();
  const sidebarRef = useRef<HTMLElement>(null);
  const { resolvedTheme } = useTheme();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
    libraries: LIBRARIES,
  });

  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Held in state (not just the ref) so the theme-style effect below
  // re-runs once the map instance actually exists.
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);

  // Filter state — initialized from URL query params (?category=hub&materials=plastic,paper)
  const [selectedMaterials, setSelectedMaterials] = useState<MaterialType[]>(() => {
    const raw = searchParams.get("materials");
    if (!raw) return [];
    return raw
      .split(",")
      .filter((m): m is MaterialType => (ALL_MATERIALS as readonly string[]).includes(m));
  });
  const [selectedCategory, setSelectedCategory] = useState<LocationCategory | "all">(() => {
    const c = searchParams.get("category");
    return c === "hub" || c === "kiosk" ? c : "all";
  });

  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; mode: "search" | "photo" }>({ open: false, mode: "search" });
  const [locationHelpOpen, setLocationHelpOpen] = useState(false);
  const [helpReason, setHelpReason] = useState<LocateReason>("denied");
  const helpVisible = useRef(false);

  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [picking, setPicking] = useState(false);
  const [locating, setLocating] = useState(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  // Stable reference — never changes, so GoogleMap never re-applies center on re-render
  const initialCenter = useMemo(() => ({ ...CITIES[city].center }), [city]);

  // Fetch once on mount (retryable on failure)
  // State starts as "loading", so the first fetch sets nothing synchronously.
  const fetchData = useCallback(() => {
    getLocations(city, setLocations)
      .then(setLocations)
      .catch(() => setLoadFailed(true))
      .finally(() => setIsLoadingData(false));
  }, [city]);

  const loadData = () => {
    setIsLoadingData(true);
    setLoadFailed(false);
    fetchData();
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  const openerRef = useRef<HTMLElement | null>(null);
  const closeSheet = useCallback(() => setSheet((current) => ({ ...current, open: false })), []);
  const sheetVisible = useRef(false);
  const afterSheetClose = useRef<(() => void) | null>(null);
  const afterHelpClose = useRef<(() => void) | null>(null);
  useEffect(() => {
    // Past phone width no sheet is mounted, so it never reports that it closed.
    if (!isPhone) sheetVisible.current = false;
    else if (sheet.open) sheetVisible.current = true;
  }, [sheet.open, isPhone]);
  // Release the outgoing sheet’s focus trap before opening another modal.
  const closeSheetThen = useCallback((action: () => void) => {
    if (isPhone && sheetVisible.current) {
      afterSheetClose.current = action;
      closeSheet();
    } else {
      closeSheet();
      action();
    }
  }, [isPhone, closeSheet]);

  // next-themes resolves the theme only after hydration, so the map can be
  // created with the wrong style. Re-apply styles whenever the theme (or the
  // map instance) changes — the options prop alone doesn't cover this race.
  useEffect(() => {
    mapInstance?.setOptions({
      styles: resolvedTheme === "dark" ? MAP_STYLE_DARK : MAP_STYLE_LIGHT,
    });
  }, [mapInstance, resolvedTheme]);

  // If ?focus=<slug> is in the URL, pan to that location and open its panel
  // once both the map and the data are ready. Only once per slug: the URL also
  // changes with every filter, which must not reopen a closed panel.
  const focusedSlug = useRef<string | null>(null);
  useEffect(() => {
    const slug = searchParams.get("focus");
    if (!slug || !mapInstance || focusedSlug.current === slug) return;
    // A shared link to a Seoul point opens Seoul; the map remounts with its points.
    if (isSeoulSlug(slug) && city !== "seoul") return setCity("seoul");

    const target = locations.find((l) => l.slug === slug);
    if (!target) {
      // A shared link to a point in the other city opens that city.
      if (!isSeoulSlug(slug) && !isLoadingData) {
        getLocationBySlug(slug)
          .then((found) => {
            if (found && cityOf(found.position) !== city) setCity(cityOf(found.position));
          })
          .catch(() => {}); // the map still shows this city
      }
      return;
    }

    focusedSlug.current = slug;
    // Syncs the selection with the ?focus= link once the map and data are ready.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedLocation(target);
    mapInstance.panTo({ lat: target.position.lat, lng: target.position.lng });
    mapInstance.setZoom(16);
  }, [searchParams, mapInstance, locations, city, isLoadingData]);

  const filtered = useMemo(() => {
    return locations.filter((loc) => {
      const materialMatch =
        selectedMaterials.length === 0 ||
        selectedMaterials.some((m) => loc.materials.includes(m));
      const categoryMatch =
        selectedCategory === "all" || loc.category === selectedCategory;
      return materialMatch && categoryMatch;
    });
  }, [locations, selectedMaterials, selectedCategory]);

  // Persist filter state to the URL so it survives reloads and can be shared.
  // Preserve any existing params (e.g. ?focus=<slug>).
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (selectedCategory === "all") params.delete("category");
    else params.set("category", selectedCategory);
    if (selectedMaterials.length === 0) params.delete("materials");
    else params.set("materials", selectedMaterials.join(","));
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedMaterials]);

  const nearest = useMemo(
    () => (origin ? nearestOpenFirst(origin, filtered, NEAREST_COUNT) : []),
    [origin, filtered]
  );
  const nearIds = useMemo(() => new Set(nearest.map(({ location }) => location.id)), [nearest]);

  const focusOrigin = useCallback((pos: LatLng) => {
    setOrigin(pos);
    setPicking(false);
    // The drawer is mobile-only; reopening it there brings the results into view.
    setSheet((current) => ({ ...current, mode: current.open ? current.mode : "search", open: true }));

    const map = mapRef.current;
    if (!map) return;
    const top = nearestOpenFirst(pos, filtered, NEAREST_COUNT);
    if (top.length === 0) {
      map.panTo(pos);
      map.setZoom(14);
      return;
    }
    const bounds = new google.maps.LatLngBounds(pos);
    top.forEach(({ location }) => bounds.extend(location.position));
    map.fitBounds(bounds, 80);
  }, [filtered]);

  const locateUser = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    try {
      const pos = await locate();
      if (insideCity(pos, city)) {
        if (helpVisible.current) afterHelpClose.current = () => focusOrigin(pos);
        else focusOrigin(pos);
      } else toast.error(t("nearest.outsideCity", { in: t(`city.${city}In`) }));
      setLocationHelpOpen(false);
    } catch (error) {
      setHelpReason(error instanceof LocateError ? error.reason : "unavailable");
      if (helpVisible.current) toast.error(t("map.geoError"));
      closeSheetThen(() => {
        helpVisible.current = true;
        setLocationHelpOpen(true);
      });
    } finally {
      setLocating(false);
    }
  }, [locating, focusOrigin, t, city, closeSheetThen]);

  const togglePicking = () => {
    // Close the mobile drawer so the map underneath can be tapped.
    if (!picking) closeSheet();
    setPicking(!picking);
  };

  const clearOrigin = () => {
    setOrigin(null);
    setPicking(false);
  };

  const handleMarkerClick = useCallback((loc: Location) => {
    closeSheetThen(() => setSelectedLocation(loc));
    if (mapRef.current) {
      mapRef.current.panTo({ lat: loc.position.lat, lng: loc.position.lng });
    }
  }, [closeSheetThen]);

  // After a photo sets the filter, frame the origin and its new nearest points.
  const [photoApplied, setPhotoApplied] = useState(0);
  const [photoMaterials, setPhotoMaterials] = useState<MaterialType[]>([]);
  const target = useMemo(
    () => photoTarget(origin, locations, photoMaterials),
    [origin, locations, photoMaterials]
  );
  useEffect(() => {
    if (!photoApplied || !origin || nearest.length === 0 || !mapRef.current) return;
    const bounds = new google.maps.LatLngBounds(origin);
    nearest.forEach(({ location }) => bounds.extend(location.position));
    mapRef.current.fitBounds(bounds, 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoApplied]);

  const applyPhotoMaterials = useCallback((materials: MaterialType[]) => {
    setSelectedMaterials(materials);
    setSelectedCategory("all");
    setPhotoMaterials(materials);
    setPhotoApplied((n) => n + 1);
  }, []);

  // Changing the filters by hand ends the photo's highlight.
  const changeMaterials = (materials: MaterialType[]) => {
    setSelectedMaterials(materials);
    setPhotoMaterials([]);
  };
  const changeCategory = (category: LocationCategory | "all") => {
    setSelectedCategory(category);
    setPhotoMaterials([]);
  };

  const whatIsThis = (
    <>
    <FirstVisitHint />
    <WhatIsThis
      hasOrigin={origin !== null}
      target={target}
      onApply={applyPhotoMaterials}
      onReset={() => setPhotoMaterials([])}
      onLocate={locateUser}
      onShow={() => target && handleMarkerClick(target.location)}
    />
    </>
  );

  const nearestPanel = (
    <NearestPanel
      origin={origin}
      nearest={nearest}
      locating={locating}
      picking={picking}
      onOrigin={focusOrigin}
      onLocate={locateUser}
      onTogglePick={togglePicking}
      onClear={clearOrigin}
      onSelect={handleMarkerClick}
    />
  );

  const tripPlanner = <TripPlanner origin={origin} locations={locations} onLocate={locateUser} />;

  const mapOptions: google.maps.MapOptions = useMemo(
    () => ({
      disableDefaultUI: true,
      clickableIcons: false,
      zoomControl: false,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
      styles: resolvedTheme === "dark" ? MAP_STYLE_DARK : MAP_STYLE_LIGHT,
      gestureHandling: "greedy",
      restriction: {
        latLngBounds: CITIES[city].bounds,
        strictBounds: false,
      },
      minZoom: 10,
      draggableCursor: picking ? "crosshair" : undefined,
    }),
    [resolvedTheme, picking, city]
  );

  if (loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted">
        <p className="text-sm text-destructive">{t("map.loadError")}</p>
      </div>
    );
  }

  if (!isLoaded || isLoadingData) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="w-[280px] h-[180px] rounded-xl" />
          <p className="text-sm text-muted-foreground">{t("map.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex">
      <h1 className="sr-only md:hidden">{t("map.title")}</h1>
      <aside ref={sidebarRef} className="hidden md:flex flex-col w-64 shrink-0 border-r border-border bg-background overflow-y-auto overscroll-contain scroll-clean">
        <div className="p-4">
          <h1 className="heading text-sm font-bold text-foreground mb-4">
            {t("map.title")}
          </h1>
          {whatIsThis}
          <div className="border-t border-border my-4" />
          {nearestPanel}
          {tripPlanner}
          <div className="border-t border-border my-4" />
          <FilterPanel
            selectedMaterials={selectedMaterials}
            selectedCategory={selectedCategory}
            onMaterialsChange={changeMaterials}
            onCategoryChange={changeCategory}
          />
        </div>
        <div className="px-4 pb-4 mt-auto">
          <p className="text-xs text-muted-foreground">
            {filtered.length} {t("map.pointsCount")}
          </p>
        </div>
      </aside>

      <div className="relative flex-1 min-w-0">
        <GoogleMap
          mapContainerClassName="w-full h-full"
          center={initialCenter}
          zoom={CITIES[city].zoom}
          options={mapOptions}
          onLoad={(map) => { mapRef.current = map; setMapInstance(map); }}
          onClick={(e) => {
            if (picking && e.latLng) focusOrigin({ lat: e.latLng.lat(), lng: e.latLng.lng() });
            else setSelectedLocation(null);
          }}
        >
          {origin && (
            <Marker
              position={origin}
              title={t("nearest.youAreHere")}
              zIndex={999}
              icon={{
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: MARKER_COLORS.user,
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2.5,
              }}
            />
          )}
          {/* Outside the clusterer, so the highlighted point is never hidden in a cluster. */}
          {target && (
            <Marker
              position={target.location.position}
              title={target.location.name[lang]}
              zIndex={1100}
              clickable={false}
              icon={{
                path: google.maps.SymbolPath.CIRCLE,
                scale: 24,
                anchor: new google.maps.Point(0, 1.15), // centre the ring on the pin body, not its tip
                fillColor: MARKER_COLORS.user,
                fillOpacity: 0.25,
                strokeColor: MARKER_COLORS.user,
                strokeWeight: 2.5,
              }}
            />
          )}
          <MarkerClusterer
            options={{
              gridSize: 60,
              minimumClusterSize: 3,
              zoomOnClick: false,
              styles: [
                {
                  url: clusterIconUrl(),
                  width: 48,
                  height: 48,
                  textColor: "#ffffff",
                  textSize: 14,
                  fontFamily: "Archivo, sans-serif",
                  fontWeight: "700",
                },
              ],
              calculator: (markers) => ({
                text: String(markers.length),
                index: 1,
                title: "",
              }),
            }}
            onClick={(cluster) => {
              const map = mapRef.current;
              if (!map) return;
              const center = cluster.getCenter();
              if (!center) return;
              const currentZoom = map.getZoom() ?? CITIES[city].zoom;
              const targetZoom = Math.min(currentZoom + 3, 17);
              map.panTo(center);
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                map.setZoom(targetZoom);
                return;
              }
              // Step zoom with a short delay for a smooth animated feel
              setTimeout(() => map.setZoom(currentZoom + 1), 0);
              setTimeout(() => map.setZoom(currentZoom + 2), 180);
              setTimeout(() => map.setZoom(targetZoom), 360);
            }}
          >
            {(clusterer) => (
              <>
                {filtered.map((loc) => {
                  const isSelected = selectedLocation?.id === loc.id;
                  const emphasized = isSelected || nearIds.has(loc.id);
                  const size = pinSize(emphasized);
                  return (
                    <Marker
                      key={loc.id}
                      position={{ lat: loc.position.lat, lng: loc.position.lng }}
                      clusterer={clusterer}
                      title={loc.name[lang]}
                      icon={{
                        url: pinIconUrl(loc.category, { dark: resolvedTheme === "dark", emphasized }),
                        scaledSize: new google.maps.Size(size.width, size.height),
                        anchor: new google.maps.Point(size.anchorX, size.anchorY),
                      }}
                      onClick={() => handleMarkerClick(loc)}
                      onMouseOver={() => setHoveredId(loc.id)}
                      onMouseOut={() => setHoveredId(null)}
                      zIndex={isSelected ? 1000 : emphasized ? 500 : 1}
                    />
                  );
                })}

                {/* OverlayView, not InfoWindow: InfoWindow forces a white
                    background, an arrow tail and a close button, which is
                    far too heavy for a hover hint. */}
                {(() => {
                  const hovered = filtered.find((l) => l.id === hoveredId);
                  if (!hovered || hovered.id === selectedLocation?.id) return null;
                  return (
                    <OverlayView
                      position={{
                        lat: hovered.position.lat,
                        lng: hovered.position.lng,
                      }}
                      mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                      // Centers the bubble horizontally above the pin tip.
                      // y = -(height + 50) → 50px gap above the 45px pin.
                      getPixelPositionOffset={(width, height) => ({
                        x: -(width / 2),
                        y: -(height + 50),
                      })}
                    >
                      <div
                        className="bg-card border border-border text-foreground text-xs font-semibold rounded-lg px-2.5 py-1 shadow-md whitespace-nowrap pointer-events-none"
                      >
                        {hovered.name[lang]}
                      </div>
                    </OverlayView>
                  );
                })()}
              </>
            )}
          </MarkerClusterer>
        </GoogleMap>

        <MapControls map={mapRef} locating={locating} onLocate={locateUser} />

        {picking && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-background/95 border border-accent/40 text-accent text-sm md:text-xs font-medium rounded-xl pl-3 pr-2 py-2 shadow-lg w-max max-w-[calc(100%-9rem)] md:max-w-none md:whitespace-nowrap">
            {t("nearest.pickHint")}
            <button
              onClick={() => setPicking(false)}
              aria-label={t("common.cancel")}
              className="phone-press flex items-center justify-center w-11 h-11 -my-3.5 -mr-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Data load failure overlay */}
        {loadFailed && (
          <div className="absolute inset-0 flex items-center justify-center z-[5] pointer-events-none">
            <div className="bg-background/95 border border-border rounded-xl px-6 py-4 text-center shadow-xl pointer-events-auto">
              <p className="text-sm text-muted-foreground">{t("map.dataError")}</p>
              <button
                onClick={loadData}
                className="phone-press min-h-11 md:min-h-0 text-sm md:text-xs text-accent hover:underline mt-1 block mx-auto"
              >
                {t("common.retry")}
              </button>
            </div>
          </div>
        )}

        {!loadFailed && filtered.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-[5] pointer-events-none">
            <div className="bg-background/95 border border-border rounded-xl px-6 py-4 text-center shadow-xl pointer-events-auto">
              <p className="text-sm text-muted-foreground">{t("map.noResults")}</p>
              <button
                onClick={() => {
                  setSelectedMaterials([]);
                  setSelectedCategory("all");
                }}
                className="phone-press min-h-11 md:min-h-0 text-sm md:text-xs text-accent hover:underline mt-1 block mx-auto"
              >
                {t("map.filterClearAll")}
              </button>
            </div>
          </div>
        )}

        <LocationDetailPanel
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
        />

        <div className="md:hidden absolute top-4 inset-x-4 z-10 flex items-stretch gap-2">
          <button
            onClick={(e) => {
              openerRef.current = e.currentTarget;
              setSelectedLocation(null);
              setSheet({ open: true, mode: "search" });
            }}
            aria-expanded={sheet.open && sheet.mode === "search"}
            className="phone-press flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-background/95 px-4 text-sm font-medium shadow-lg"
          >
            <Search className="size-5 shrink-0" />
            <span className="min-w-0 text-left">{t("map.searchAndFilters")}</span>
            {(selectedMaterials.length > 0 || selectedCategory !== "all") && (
              <span className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-sm text-accent-foreground">
                {selectedMaterials.length + (selectedCategory !== "all" ? 1 : 0)}
              </span>
            )}
          </button>
          <button
            onClick={(e) => {
              openerRef.current = e.currentTarget;
              setSelectedLocation(null);
              setSheet({ open: true, mode: "photo" });
            }}
            aria-label={t("classify.title")}
            aria-expanded={sheet.open && sheet.mode === "photo"}
            className="phone-press flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full bg-primary px-3 text-primary-foreground shadow-lg"
          >
            <Camera className="size-5" />
          </button>
        </div>

        {!locationHelpOpen && <MobileSheet
          open={sheet.open}
          onClose={closeSheet}
          finalFocus={openerRef}
          onOpenChangeComplete={(open) => {
            sheetVisible.current = open;
            if (!open) {
              const action = afterSheetClose.current;
              afterSheetClose.current = null;
              action?.();
            }
          }}
          title={t(sheet.mode === "photo" ? "classify.title" : "map.searchAndFilters")}
          footer={sheet.mode === "search" ? (
            <Button onClick={closeSheet} className="phone-press min-h-12 w-full text-sm">
              {t("map.showPoints", { count: filtered.length })}
            </Button>
          ) : undefined}
        >
          {sheet.mode === "photo" ? (
            <WhatIsThis
              hideTitle
              hasOrigin={origin !== null}
              target={target}
              onApply={applyPhotoMaterials}
              onReset={() => setPhotoMaterials([])}
              onLocate={locateUser}
              onShow={() => target && handleMarkerClick(target.location)}
            />
          ) : (
            <>
              <FirstVisitHint />
              {nearestPanel}
              {tripPlanner}
              <div className="border-t border-border my-4" />
              <FilterPanel
                selectedMaterials={selectedMaterials}
                selectedCategory={selectedCategory}
                onMaterialsChange={changeMaterials}
                onCategoryChange={changeCategory}
              />
            </>
          )}
        </MobileSheet>}
        <LocationHelp
          open={locationHelpOpen}
          reason={helpReason}
          onClose={() => setLocationHelpOpen(false)}
          onClosed={() => {
            helpVisible.current = false;
            const action = afterHelpClose.current;
            afterHelpClose.current = null;
            action?.();
          }}
          locating={locating}
          onRetry={locateUser}
          onEnterAddress={() => {
            if (isPhone) setSheet({ open: true, mode: "search" });
            else sidebarRef.current?.querySelector<HTMLInputElement>('input:not([type="file"])')?.focus();
          }}
          onPick={() => { closeSheet(); setPicking(true); }}
        />
      </div>
    </div>
  );
}
