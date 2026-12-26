import { describe, expect, it } from "vitest";
import { gapBand, gapGrid, shareWithin } from "@/lib/gaps";
import type { Location } from "@/types";

const at = (lat: number, lng: number) => ({ position: { lat, lng } }) as Location;

describe("gapGrid", () => {
  it("has no coverage when there are no points", () => {
    const grid = gapGrid([], 5);
    expect(grid.cells.every((c) => c.km === Infinity)).toBe(true);
    expect(shareWithin(grid, 2)).toBe(0);
  });

  it("measures from the cell middle to the nearest point", () => {
    const grid = gapGrid([at(37.5326, 127.0246)], 5);
    const near = Math.min(...grid.cells.map((c) => c.km));
    expect(near).toBeLessThan(3.6); // at most half a 5 km cell diagonal
    expect(grid.cells.length).toBe(grid.rows * grid.cols);
  });

  it("sorts a distance into a band, with grey past 5 km", () => {
    expect([0.2, 0.5, 0.9, 1.5, 2.5, 5, 5.1, Infinity].map(gapBand)).toEqual([0, 0, 1, 2, 3, 3, 4, 4]);
  });
});
