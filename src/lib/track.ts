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

/** Where the visitor came from: the `utm_source` of the link, or the site that sent them. */
function readSource(): string | null {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  if (utm) return utm;
  if (!document.referrer) return null;
  const referrer = new URL(document.referrer);
  return referrer.host !== window.location.host ? referrer.hostname : null;
}
