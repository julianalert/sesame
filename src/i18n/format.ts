import { site } from "@/lib/site";

const lang = "fr-FR";

/** Fills `{name}` placeholders in a string. */
export function t(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

/**
 * Encounter date as a heading, e.g. "Jeudi 26 novembre à 10:30".
 * Dates are always shown in French time, whatever the viewer's zone.
 */
export function formatDateTime(iso: string) {
  const text = new Intl.DateTimeFormat(lang, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: site.timeZone,
  }).format(new Date(iso));
  return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: site.timeZone,
  }).format(new Date(iso));
}

export function formatShortDateTime(iso: string) {
  return new Intl.DateTimeFormat(lang, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: site.timeZone,
  }).format(new Date(iso));
}

function offsetMinutes(at: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: site.timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** Reads a `datetime-local` value as French wall-clock time and returns an ISO instant. */
export function localToIso(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  return new Date(guess - offsetMinutes(new Date(guess)) * 60000).toISOString();
}

/** First instant of the current month in France, as ISO. */
export function monthStartIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: site.timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return localToIso(`${y}-${m}-01T00:00`)!;
}

/** "45 min", "1 h", "1 h 30". */
export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${String(rest).padStart(2, "0")}` : `${minutes / 60} h`;
}

export function formatPrice(amount: number) {
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** A calendar day ("2026-11-30") as "30 nov.". */
export function formatDay(day: string) {
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

/** Today's date in France, as "2026-11-30". */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(now);
}

/** "12 %", "3,4 %". A dash when there is nothing to divide by. */
export function formatShare(part: number, whole: number) {
  if (!whole) return "-";
  return new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: part / whole < 0.1 ? 1 : 0 }).format(
    part / whole,
  );
}

export function formatCount(value: number) {
  return new Intl.NumberFormat(lang).format(value);
}
