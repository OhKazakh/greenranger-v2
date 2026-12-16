import type { WasteClass } from "@/lib/classify";
import type { MaterialType } from "@/types";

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
