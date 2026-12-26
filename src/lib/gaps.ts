import type { LatLng, Location } from "@/types";
import { CITIES } from "@/lib/cities";
import { haversineKm } from "@/lib/geo";

export interface GapCell {
  row: number; // 0 = north edge
  col: number; // 0 = west edge
  km: number; // to the nearest point; Infinity when there are none
}

export interface GapGrid {
  rows: number;
  cols: number;
  cells: GapCell[];
}

const KM_PER_DEG_LAT = 111.2;

// Distance from the middle of each cell to the nearest point. This is distance only: the
// open data has no housing or population, so it cannot say who lives near a gap.
export function gapGrid(points: Location[], cellKm = 1, city: keyof typeof CITIES = "seoul"): GapGrid {
  const { north, south, east, west } = CITIES[city].bounds;
  const midLat = (north + south) / 2;
  const kmPerDegLng = KM_PER_DEG_LAT * Math.cos((midLat * Math.PI) / 180);
  const rows = Math.ceil(((north - south) * KM_PER_DEG_LAT) / cellKm);
  const cols = Math.ceil(((east - west) * kmPerDegLng) / cellKm);
  const cells: GapCell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const centre: LatLng = {
        lat: north - ((row + 0.5) * cellKm) / KM_PER_DEG_LAT,
        lng: west + ((col + 0.5) * cellKm) / kmPerDegLng,
      };
      let km = Infinity;
      for (const p of points) {
        // Cheap reject before the exact distance.
        if (Math.abs(p.position.lat - centre.lat) * KM_PER_DEG_LAT > Math.min(km, 1e9)) continue;
        km = Math.min(km, haversineKm(centre, p.position));
      }
      cells.push({ row, col, km });
    }
  }
  return { rows, cols, cells };
}

export const GAP_STEPS_KM = [0.5, 1, 2] as const;

// Further than this from every point there is no data to judge by: the river, the hills and
// the districts with no file all look the same, so those squares are left grey, not red.
export const NO_DATA_KM = 5;

// 0 = within 500 m ... 3 = 2 to 5 km, 4 = no data nearby
export const gapBand = (km: number) => {
  if (km > NO_DATA_KM) return 4;
  const i = GAP_STEPS_KM.findIndex((s) => km <= s);
  return i === -1 ? 3 : i;
};

// Share of squares with a point within km, among squares that have data nearby.
export const shareWithin = (grid: GapGrid, km: number) => {
  const judged = grid.cells.filter((c) => c.km <= NO_DATA_KM);
  return judged.length === 0 ? 0 : judged.filter((c) => c.km <= km).length / judged.length;
};
