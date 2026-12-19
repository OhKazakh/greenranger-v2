import { CITIES, DEFAULT_CITY, type City } from "@/lib/cities";
import type { Lang } from "@/types";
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

// A weekday closed on one day is written after the hours: "09:30–19:00; closed Mon".
// That keeps the schedule in the three existing text columns, so no database change.
const CLOSED_DAY = /;\s*closed\s+(mon|tue|wed|thu|fri)/i;
const DAY_NUMBER = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5 } as const;

export function splitWeekdays(weekdays: string): { hours: string; closedDay: number | null } {
  const m = CLOSED_DAY.exec(weekdays);
  return {
    hours: weekdays.replace(CLOSED_DAY, "").trim(),
    closedDay: m ? DAY_NUMBER[m[1].toLowerCase() as keyof typeof DAY_NUMBER] : null,
  };
}

// "09:30–19:00 (closed on Monday)" in the visitor's language.
export function weekdaysText(weekdays: string, lang: Lang, t: (key: "location.closedOn", vars: { day: string }) => string): string {
  const { hours, closedDay } = splitWeekdays(weekdays);
  if (closedDay === null) return hours;
  // 2024-01-01 was a Monday
  const day = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, closedDay)));
  return `${hours} (${t("location.closedOn", { day })})`;
}

export function todaysHours(schedule: Schedule | null, now = new Date(), city: City = DEFAULT_CITY): string | null {
  if (!schedule) return null;
  const { day } = cityClock(now, city);
  if (day === 0) return schedule.sunday;
  if (day === 6) return schedule.saturday;
  const { hours, closedDay } = splitWeekdays(schedule.weekdays ?? "");
  return closedDay === day ? null : hours || null;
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
  const from = openH * 60 + openM;
  const to = closeH * 60 + closeM;
  // shortcut: an overnight range ("22:00–02:00") is judged on its own start day only, so the small hours after midnight count against the next day's schedule
  const isOpen = from <= to ? from <= minutes && minutes < to : minutes >= from || minutes < to;
  return isOpen ? "open" : "closed";
}
