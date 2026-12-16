import { CITIES, DEFAULT_CITY, type City } from "@/lib/cities";
import type { Schedule } from "@/types";

export type OpenStatus = "open" | "closed" | "unknown";

const HOURS = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/;

function cityClock(now: Date, city: City) {
  const shifted = new Date(now.getTime() + CITIES[city].utcOffsetHours * 60 * 60 * 1000);
  return {
    day: shifted.getUTCDay(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function todaysHours(schedule: Schedule | null, now = new Date(), city: City = DEFAULT_CITY): string | null {
  if (!schedule) return null;
  const { day } = cityClock(now, city);
  if (day === 0) return schedule.sunday;
  if (day === 6) return schedule.saturday;
  return schedule.weekdays || null;
}

export function openStatus(schedule: Schedule | null, now = new Date(), city: City = DEFAULT_CITY): OpenStatus {
  if (!schedule || (!schedule.weekdays && !schedule.saturday && !schedule.sunday)) {
    return "unknown";
  }

  const hours = todaysHours(schedule, now, city);
  if (!hours) return "closed";

  const match = HOURS.exec(hours);
  if (!match) return "unknown";

  const [openH, openM, closeH, closeM] = match.slice(1).map(Number);
  const { minutes } = cityClock(now, city);
  return openH * 60 + openM <= minutes && minutes < closeH * 60 + closeM ? "open" : "closed";
}
