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

/** "mer. 2 déc.": a calendar day in little room. */
export function formatShortDay(day: string) {
  return new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

/**
 * The current instant, in milliseconds. Pages read it once, after their data
 * (which makes them dynamic), and hand it down so every row agrees.
 */
export const nowMs = () => Date.now();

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

/** The calendar day of an instant, in France: "2026-12-02". */
export function dayOf(iso: string) {
  return todayIso(new Date(iso));
}

/** A calendar day moved by a number of days. */
export function addDays(day: string, count: number) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + count)).toISOString().slice(0, 10);
}

/** Days from today to a calendar day: negative in the past. */
export function daysFromToday(day: string, today = todayIso()) {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** "14:30", in French time. */
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", timeZone: site.timeZone }).format(
    new Date(iso),
  );
}

/** A calendar day in full: "Mercredi 2 décembre", with the year when it is not this one. */
export function formatLongDay(day: string) {
  const text = new Intl.DateTimeFormat(lang, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: day.slice(0, 4) === todayIso().slice(0, 4) ? undefined : "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
  return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
}

/** A calendar day next to today: "aujourd'hui", "demain", "il y a 3 j", "dans 5 j", then the date. */
export function formatRelativeDay(day: string, today = todayIso()) {
  const n = daysFromToday(day, today);
  if (n === 0) return "aujourd'hui";
  if (n === 1) return "demain";
  if (n === -1) return "hier";
  if (n < 0 && n >= -30) return `il y a ${-n} j`;
  if (n > 0 && n <= 30) return `dans ${n} j`;
  return formatDate(`${day}T12:00:00Z`);
}

/** The hour in France, 0 to 23. */
export function currentHour(now = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-US", { hour: "2-digit", hourCycle: "h23", timeZone: site.timeZone }).format(now),
  );
}

/** An instant as a `datetime-local` value in French time: "2026-12-02T14:30". */
export function isoToLocal(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: site.timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
