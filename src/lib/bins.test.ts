import { describe, expect, it } from "vitest";
import en from "@/i18n/en.json";
import kk from "@/i18n/kk.json";
import ko from "@/i18n/ko.json";
import ru from "@/i18n/ru.json";
import { BINS, binForClass, binForMaterial } from "@/lib/bins";
import { WASTE_CLASSES } from "@/lib/classify";
import { ALL_MATERIALS } from "@/lib/constants";

describe("bins", () => {
  it("has a bin for every class the model can return and every material", () => {
    for (const cls of WASTE_CLASSES) expect(BINS).toContain(binForClass(cls));
    for (const m of ALL_MATERIALS) expect(BINS).toContain(binForMaterial(m));
  });

  it("names every bin in every language", () => {
    for (const dict of [en, ru, kk, ko]) {
      for (const names of [dict.bins, dict.seoul.bins, dict.seoul.rules]) {
        expect(Object.keys(names).sort()).toEqual([...BINS].sort());
      }
    }
  });

  it("puts look-alike items where they belong", () => {
    expect(binForClass("cardboard")).toBe("paper");
    expect(binForClass("food")).toBe("food");
    expect(binForClass("battery")).toBe("batteries");
    expect(binForClass("electronics")).toBe("electronics");
    expect(binForMaterial("aluminium")).toBe("metal");
    expect(binForMaterial("batteries")).toBe("batteries");
  });
});
