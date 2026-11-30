import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { purgeOldEvents, recordEvent } from "@/lib/audience";
import { quizSteps } from "@/lib/quiz";

/**
 * Receives what the public site reports about a visit: a page shown, a step of
 * the contact form reached. A sent form is recorded by the lead action itself,
 * never from here, so it cannot be faked.
 *
 * Always answers 204: the browser has nothing to do with the outcome.
 */
const eventSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("pageview"),
    path: z.string().regex(/^\/[a-z0-9\-/]{0,150}$/),
    source: z.string().max(200).nullish(),
  }),
  z.object({ name: z.literal("quiz_step"), step: z.enum(quizSteps) }),
]);

const done = () => new Response(null, { status: 204 });

/** "Google.com " → "google.com". Anything unexpected is dropped rather than stored. */
function cleanSource(value: string | null | undefined) {
  const cleaned = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 80);
  return cleaned || null;
}

export async function POST(request: NextRequest) {
  // Only the site's own pages may report a visit.
  const origin = request.headers.get("origin");
  if (origin && !URL.canParse(origin)) return done();
  if (origin && new URL(origin).host !== request.headers.get("host")) return done();

  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return done();
  const event = parsed.data;

  await recordEvent(event.name === "pageview" ? { ...event, source: cleanSource(event.source) } : event);

  // Housekeeping, once in a while, after the answer has left.
  if (Math.random() < 0.005) after(purgeOldEvents);
  return done();
}
