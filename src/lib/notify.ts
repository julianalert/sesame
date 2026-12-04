import "server-only";
import { serviceName } from "@/content/services";
import { dict } from "@/i18n/get-dictionary";
import { adminOrigin } from "@/lib/crm/host";
import { fit as fitLabels, offerOf } from "@/lib/crm/labels";
import { leadPath } from "@/lib/crm/paths";
import { isEmailConfigured, newLeadEmail, sendEmail } from "@/lib/email";
import { zoneLabel } from "@/lib/labels";
import type { TimePref } from "@/lib/quiz";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/server";
import type { Lead } from "@/lib/types";

/**
 * E-mail notices to the team. They go to the administrators only, never to
 * the home helpers, and never stand in the way of what triggered them: a
 * notice that cannot be sent is logged and forgotten.
 */

/** Above this many requests in an hour, something is filling the form in bulk: the mailboxes are spared. */
const maxNoticesPerHour = 20;

/** Every administrator: the ones who signed in, and the ones added who have not yet. */
async function administratorEmails() {
  const admin = createAdminClient();
  const [allowed, profiles] = await Promise.all([
    admin.from("ladoalado_staff_emails").select("email"),
    admin.from("ladoalado_profiles").select("email").eq("role", "staff"),
  ]);
  if (allowed.error) console.error("administratorEmails (allowed) failed:", allowed.error.message);
  if (profiles.error) console.error("administratorEmails (profiles) failed:", profiles.error.message);
  const emails = [...(allowed.data ?? []), ...(profiles.data ?? [])].map((row) => String(row.email ?? "").trim().toLowerCase());
  return [...new Set(emails)].filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)).sort();
}

/** Tells the administrators that a request came in through the contact form. Never throws. */
export async function notifyNewLead(lead: Lead): Promise<void> {
  if (!isEmailConfigured || !isAdminConfigured) return;
  try {
    const admin = createAdminClient();
    const recent = await admin
      .from("ladoalado_leads")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
    if ((recent.count ?? 0) > maxNoticesPerHour) {
      console.error(`notifyNewLead: ${recent.count} requests in an hour, no notice sent for ${lead.id}.`);
      return;
    }

    const to = await administratorEmails();
    if (to.length === 0) return;

    const q = dict.quiz;
    const forOther = lead.requester_type !== "self";
    const sent = await sendEmail(
      to,
      newLeadEmail({
        link: `${adminOrigin()}${leadPath(lead.id)}`,
        name: lead.full_name,
        phone: lead.phone,
        email: lead.email,
        fit: fitLabels[lead.fit].label,
        outOfArea: lead.fit === "waitlist",
        lines: [
          ["Offre", offerOf(lead.offer)?.label],
          ["Services souhaités", lead.activities.map(serviceName).join(", ")],
          ["Autre idée", lead.activity_other],
          ["Ville", zoneLabel(lead.zone)],
          ["Fréquence", q.rhythm.options[lead.rhythm]],
          ["Moment", lead.time_prefs.map((key) => q.time.options[key as TimePref] ?? key).join(", ")],
          ["Demande faite par", q.who.options[lead.requester_type]],
          ["Pour", forOther ? lead.beneficiary_name : null],
          ["Contact préféré", q.contact.methods[lead.contact_method]],
        ],
        message: lead.message,
      }),
      // Answering the notice writes to the person who asked.
      lead.email,
    );
    if (!sent) console.error(`notifyNewLead: the notice for ${lead.id} was not sent.`);
  } catch (error) {
    console.error("notifyNewLead failed:", error instanceof Error ? error.message : error);
  }
}
