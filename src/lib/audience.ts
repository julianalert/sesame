import "server-only";
import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { QuizStep } from "@/lib/quiz";
import { todayIso } from "@/i18n/format";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/server";

/**
 * In-house audience measurement, without cookies. See the migration
 * `audience.sql` for what is stored and why nobody can be identified.
 */
export type AudienceEvent =
  | { name: "pageview"; path: string; source?: string | null }
  | { name: "quiz_step"; step: QuizStep }
  | { name: "lead" };

/** Events are kept this long, then deleted. */
export const retentionMonths = 25;

const secret =
  process.env.AUDIENCE_SALT ?? process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/**
 * Only the live site is measured: a developer's machine and Vercel previews
 * usually share its database and would add visits that never happened.
 * `AUDIENCE_IN_DEV=1` records them anyway, to try the feature out.
 */
const live = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === "production"
  : process.env.NODE_ENV === "production";
export const isAudienceEnabled = isAdminConfigured && (live || process.env.AUDIENCE_IN_DEV === "1");

const botPattern =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|pingdom|uptime|monitor|preview|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|go-http|java\//i;

/**
 * Stores one event for the person behind the current request. Never throws:
 * a failed measurement must not break a page or a form.
 *
 * Signed-in people are left out, so the team's own visits do not count.
 */
export async function recordEvent(event: AudienceEvent): Promise<void> {
  if (!isAudienceEnabled) return;
  try {
    const [headerList, cookieStore] = await Promise.all([headers(), cookies()]);
    const userAgent = headerList.get("user-agent") ?? "";
    if (!userAgent || botPattern.test(userAgent)) return;
    if (cookieStore.getAll().some((c) => c.name.startsWith("sb-"))) return;

    const ip = headerList.get("x-forwarded-for")?.split(",")[0].trim() || headerList.get("x-real-ip") || "";
    // Changes every day and cannot be turned back into an IP address.
    const visitor = createHmac("sha256", secret).update(`${todayIso()}|${ip}|${userAgent}`).digest("hex").slice(0, 24);

    const { error } = await createAdminClient()
      .from("ladoalado_events")
      .insert({
        visitor,
        name: event.name,
        path: event.name === "pageview" ? event.path : null,
        step: event.name === "quiz_step" ? event.step : null,
        source: event.name === "pageview" ? (event.source ?? null) : null,
        device: /mobi|android|iphone|ipad/i.test(userAgent) ? "mobile" : "desktop",
      });
    if (error) console.error("recordEvent failed:", error.message);
  } catch (error) {
    console.error("recordEvent failed:", error);
  }
}

/** Deletes the events older than the retention period. */
export async function purgeOldEvents(): Promise<void> {
  if (!isAudienceEnabled) return;
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - retentionMonths);
  const { error } = await createAdminClient().from("ladoalado_events").delete().lt("created_at", cutoff.toISOString());
  if (error) console.error("purgeOldEvents failed:", error.message);
}
