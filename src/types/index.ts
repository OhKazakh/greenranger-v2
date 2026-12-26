export type Lang = "ru" | "en" | "kk" | "ko";

export type MaterialType =
  | "plastic"
  | "paper"
  | "glass"
  | "metal"
  | "aluminium"
  | "bottles"
  | "clothes"
  | "electronics"
  | "batteries"
  | "industrial";

// Category: big hub vs small public kiosk
export type LocationCategory = "hub" | "kiosk";

export interface LatLng {
  lat: number;
  lng: number;
}

// Translated string in all 3 locales
export interface I18nString {
  ru: string;
  en: string;
  kk: string;
  ko: string;
}

export interface Schedule {
  weekdays: string | null; // e.g. "09:00–18:00"
  saturday: string | null;
  sunday: string | null;
}

// A recycling location
export interface Location {
  id: string;
  slug: string;                  // URL-friendly id, e.g. "kazrecycle-service"
  category: LocationCategory;
  name: I18nString;
  description: I18nString;
  address: I18nString;
  position: LatLng;
  materials: MaterialType[];
  schedule: Schedule | null;
  phone: string | null;
  website: string | null;
  photos: string[];              // array of image URLs (empty = no photos)
  verified: boolean;             // manually confirmed as active
  lastConfirmedAt: string | null; // ISO date; null = nobody has vouched for it
  createdAt: string;             // ISO date string
}

// User (from JWT payload decoded on frontend)
export interface User {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
}

// Submit form payload (new location suggestion)
export interface SubmitLocationPayload {
  name: string;
  address: string;
  lat: number;
  lng: number;
  materials: MaterialType[];
  description: string;
  phone?: string;
  website?: string;
}

// Review
export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

export interface ReviewsResponse {
  reviews: Review[];
  avgRating: number | null;
  count: number;
}

// Material metadata (display name + icon)
export interface MaterialMeta {
  id: MaterialType;
  label: I18nString;
  icon: string;    // emoji fallback
}
