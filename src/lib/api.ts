import { cityOf, type City } from "@/lib/cities";
import { getSeoulPoints, isSeoulSlug } from "@/lib/seoul";
import type {
  Location,
  SubmitLocationPayload,
  User,
  Review,
  ReviewsResponse,
} from "@/types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001") + "/api";

// Per attempt. Generous, because a sleeping free-tier backend can take 30-60s to
// wake; without a limit a stalled server leaves the UI spinning forever instead
// of showing the retry button.
const REQUEST_TIMEOUT_MS = 60_000;

// A sleeping backend fails or times out the first requests while it wakes.
// Reads are safe to repeat; writes are not, so they are never retried.
const RETRY_DELAYS_MS = [2_000, 5_000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isTimeout = (err: unknown) => err instanceof DOMException && err.name === "TimeoutError";

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const isRead = !options?.method || options.method === "GET";
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    const canRetry = isRead && attempt < RETRY_DELAYS_MS.length;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
        credentials: "include", // sends httpOnly JWT cookie automatically
        signal: options?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!canRetry || res.status < 502 || res.status > 504) break;
    } catch (err) {
      // A TypeError is what fetch throws when the connection fails.
      if (!canRetry || !(isTimeout(err) || err instanceof TypeError)) {
        throw isTimeout(err) ? new Error("Request timed out") : err;
      }
    }
    await sleep(RETRY_DELAYS_MS[attempt]);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body?.message ?? `HTTP ${res.status}`), { status: res.status });
  }

  return res.json() as Promise<T>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toLocation(r: any): Location {
  return {
    id: r.id,
    slug: r.slug,
    category: r.category,
    verified: r.verified,
    // The database has no Korean columns; Korean readers get the English text.
    name: { ru: r.nameRu, en: r.nameEn, kk: r.nameKk, ko: r.nameEn },
    description: { ru: r.descriptionRu, en: r.descriptionEn, kk: r.descriptionKk, ko: r.descriptionEn },
    address: { ru: r.addressRu, en: r.addressEn, kk: r.addressKk, ko: r.addressEn },
    position: { lat: r.lat, lng: r.lng },
    materials: r.materials,
    // no hours at all (every user-suggested point) means no schedule, not an empty one
    schedule:
      r.scheduleWeekdays || r.scheduleSaturday || r.scheduleSunday
        ? {
            weekdays: r.scheduleWeekdays || null,
            saturday: r.scheduleSaturday || null,
            sunday: r.scheduleSunday || null,
          }
        : null,
    phone: r.phone ?? null,
    website: r.website ?? null,
    photos: r.photos ?? [],
    lastConfirmedAt: r.lastConfirmedAt ?? null,
    createdAt: r.createdAt,
  };
}

// Seoul: the district points come back at once; user-submitted ones (the API can take a
// while to wake up) are passed to onLate when they arrive, merged into the full list.
export async function getLocations(city: City, onLate?: (all: Location[]) => void): Promise<Location[]> {
  const fromApi = async (options?: RequestInit) =>
    (await apiFetch<unknown[]>("/locations", options))
      .map(toLocation)
      .filter((l) => cityOf(l.position) === city);
  if (city !== "seoul") return fromApi();
  const points = await getSeoulPoints();
  fromApi()
    .then((submitted) => submitted.length > 0 && onLate?.([...points, ...submitted]))
    .catch(() => {}); // the district points are enough to show; the Astana-side API may be down
  return points;
}

// null = no such point. Any other failure throws, so the page can offer a retry.
export async function getLocationBySlug(slug: string): Promise<Location | null> {
  if (isSeoulSlug(slug)) return (await getSeoulPoints()).find((l) => l.slug === slug) ?? null;
  try {
    return toLocation(await apiFetch<unknown>(`/locations/${slug}`));
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

export async function submitLocation(payload: SubmitLocationPayload): Promise<void> {
  await apiFetch("/locations/suggest", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getReviews(slug: string): Promise<ReviewsResponse> {
  return apiFetch<ReviewsResponse>(`/locations/${slug}/reviews`);
}

export async function submitReview(
  slug: string,
  payload: { rating: number; comment?: string }
): Promise<Review> {
  return apiFetch<Review>(`/locations/${slug}/reviews`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteReview(slug: string): Promise<void> {
  await apiFetch(`/locations/${slug}/reviews`, { method: "DELETE" });
}

interface RawLocalized {
  slug: string;
  nameRu: string;
  nameEn: string;
  nameKk: string;
}

export interface MyReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  location: RawLocalized & { verified: boolean };
}

export interface MySubmission {
  id: string;
  slug: string;
  nameRu: string;
  nameEn: string;
  nameKk: string;
  category: string;
  verified: boolean;
  createdAt: string;
}

export interface MyActivity {
  reviews: MyReview[];
  submissions: MySubmission[];
}

export async function getMyActivity(): Promise<MyActivity> {
  return apiFetch<MyActivity>("/users/me/activity");
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  _count: { reviews: number; submissions: number };
}

export async function adminGetUsers(): Promise<AdminUser[]> {
  return apiFetch<AdminUser[]>("/users");
}

export async function adminGetAllLocations(): Promise<Location[]> {
  const raws = await apiFetch<unknown[]>("/locations/admin/all");
  return raws.map(toLocation);
}

export async function adminSetVerified(id: string, verified: boolean): Promise<void> {
  await apiFetch(`/locations/${id}/verify`, {
    method: "PATCH",
    body: JSON.stringify({ verified }),
  });
}

export async function adminDeleteLocation(id: string): Promise<void> {
  await apiFetch(`/locations/${id}`, { method: "DELETE" });
}

export interface AdminLocationUpdate {
  category?: "hub" | "kiosk";
  nameRu?: string;
  nameEn?: string;
  nameKk?: string;
  descriptionRu?: string;
  descriptionEn?: string;
  descriptionKk?: string;
  addressRu?: string;
  addressEn?: string;
  addressKk?: string;
  lat?: number;
  lng?: number;
  materials?: string[];
  scheduleWeekdays?: string;
  scheduleSaturday?: string;
  scheduleSunday?: string;
  phone?: string;
  website?: string;
  photos?: string[];
}

export async function adminUpdateLocation(
  id: string,
  patch: AdminLocationUpdate
): Promise<Location> {
  const raw = await apiFetch<unknown>(`/locations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return toLocation(raw);
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// The server sets the httpOnly cookie; the returned user updates the UI right away.
export async function login(payload: LoginPayload): Promise<User> {
  const res = await apiFetch<{ user: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function register(payload: RegisterPayload): Promise<User> {
  const res = await apiFetch<{ user: User }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.user;
}

// Deletes the account and its data after a password check; the server also clears the cookie.
export async function deleteAccount(password: string): Promise<void> {
  await apiFetch("/auth/delete-account", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export async function logout(): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" });
}

// Verifies the auth cookie with the server; null when logged out.
export async function getMe(): Promise<User | null> {
  try {
    return await apiFetch<User>("/auth/me");
  } catch {
    return null;
  }
}

export type ReportKind = "CLOSED" | "WRONG_HOURS" | "WRONG_ADDRESS" | "NOT_ACCEPTED" | "OTHER";

export async function confirmPoint(slug: string): Promise<{ lastConfirmedAt: string }> {
  return apiFetch(`/locations/${slug}/confirm`, { method: "POST" });
}

export async function reportPoint(slug: string, kind: ReportKind, note?: string): Promise<void> {
  await apiFetch(`/locations/${slug}/reports`, {
    method: "POST",
    body: JSON.stringify({ kind, note: note || undefined }),
  });
}

export interface AdminReport {
  id: string;
  kind: ReportKind;
  note: string | null;
  createdAt: string;
  location: { id: string; slug: string; nameEn: string };
  user: { id: string; name: string };
}

export async function adminGetReports(): Promise<AdminReport[]> {
  return apiFetch<AdminReport[]>("/admin/reports");
}

export async function adminResolveReport(id: string, status: "RESOLVED" | "DISMISSED"): Promise<void> {
  await apiFetch(`/admin/reports/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
}

export type Badge = "newcomer" | "regular" | "ranger";

export interface BoardRow {
  name: string;
  score: number;
  badge: Badge;
}

export interface MyBoard {
  score: number;
  badge: Badge;
  showOnBoard: boolean;
}

export const getBoard = () => apiFetch<BoardRow[]>("/board");
export const getMyBoard = () => apiFetch<MyBoard>("/board/me");
export const setShowOnBoard = (showOnBoard: boolean) =>
  apiFetch<{ showOnBoard: boolean }>("/board/me", { method: "PATCH", body: JSON.stringify({ showOnBoard }) });
