import type { WasteClass } from "@/lib/classify";
import type { MaterialType } from "@/types";

// Seoul's bin names and rules (seoul.bins / seoul.rules in src/i18n) follow:
//   https://news.seoul.go.kr/env/archives/564022  city-wide separation standard, Aug 2025
//   https://mediahub.seoul.go.kr/archives/2000154 clear PET, food-waste preparation, Jan 2021
//   https://mediahub.seoul.go.kr/archives/1164880 small appliances, broken glass, Jun 2018
// No official page was found for the food-waste bin itself or for leaves and plants,
// so those two tell the user to check with their district.
export const BINS = [
  "paper",
  "plastic",
  "glass",
  "metal",
  "clothes",
  "electronics",
  "batteries",
  "special",
  "food",
  "general",
] as const;

export type Bin = (typeof BINS)[number];

const CLASS_BINS: Record<WasteClass, Bin> = {
  cardboard: "paper",
  paper: "paper",
  plastic: "plastic",
  glass: "glass",
  metal: "metal",
  textile: "clothes",
  food: "food",
  vegetation: "general",
  trash: "general",
  battery: "batteries",
  electronics: "electronics",
};

const MATERIAL_BINS: Record<MaterialType, Bin> = {
  plastic: "plastic",
  bottles: "plastic",
  paper: "paper",
  glass: "glass",
  metal: "metal",
  aluminium: "metal",
  clothes: "clothes",
  electronics: "electronics",
  batteries: "batteries",
  industrial: "special",
};

export const binForClass = (cls: WasteClass): Bin => CLASS_BINS[cls];
export const binForMaterial = (material: MaterialType): Bin => MATERIAL_BINS[material];
