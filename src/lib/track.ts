import type { QuizStep } from "@/lib/quiz";

/**
 * Reports a visit to the site's own audience measurement (`/api/visit`).
 * Browser only. No cookie, nothing stored on the device, and a failure is
 * silent: measuring must never get in the visitor's way.
 */
export function track(event: { name: "pageview"; path: string } | { name: "quiz_step"; step: QuizStep }) {
  try {
    const body = JSON.stringify(event.name === "pageview" ? { ...event, source: readSource() } : event);
    void fetch("/api/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Nothing to do.
  }
}

/**
 * The `utm_source` the visit started with. Kept in memory only, nothing is
 * stored on the device: it lasts until the page is reloaded or closed.
 */
let visitUtm: string | null = null;

function readUtm(): string | null {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  if (utm) visitUtm = utm;
  return utm;
}

/**
 * The campaign that brought the visitor, to store with the request they send.
 * An ad leads to a page of the site, not to the contact form: the link's
 * `utm_source` is gone from the address by the time the form is sent.
 */
export function campaignSource(): string {
  return readUtm() ?? visitUtm ?? "";
}

/** Where the visitor came from: the `utm_source` of the link, or the site that sent them. */
function readSource(): string | null {
  const utm = readUtm();
  if (utm) return utm;
  if (!document.referrer) return null;
  const referrer = new URL(document.referrer);
  return referrer.host !== window.location.host ? referrer.hostname : null;
}
