import "server-only";
import { serviceName } from "@/content/services";
import { dict } from "@/i18n/get-dictionary";
import { adminOrigin } from "@/lib/crm/host";
import { fit as fitLabels, offerOf } from "@/lib/crm/labels";
import { leadPath } from "@/lib/crm/paths";
import { isEmailConfigured, newLeadEmail, sendEmail } from "@/lib/email";
import { zoneLabel } from "@/lib/labels";
import type { TimePref } from "@/lib/quiz";
import { site } from "@/lib/site";
import { isSmsConfigured, phoneNumber, sendSms } from "@/lib/sms";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/server";
import type { Lead } from "@/lib/types";

/**
 * Notices to the team: an e-mail to the administrators, and a text message to
 * the phones listed in `NOTIFY_SMS_TO`. Never to the home helpers, and never
 * in the way of what triggered them: a notice that cannot be sent is logged
 * and forgotten.
 */

/** Above this many requests in an hour, something is filling the form in bulk: the mailboxes are spared. */
const maxNoticesPerHour = 20;
/** Text messages stop sooner: each one is paid. */
const maxTextsPerHour = 5;

/** Phones that get a text message for each request: `NOTIFY_SMS_TO`, one number or several separated by commas. */
const teamPhones = [...new Set((process.env.NOTIFY_SMS_TO ?? "").split(",").map(phoneNumber).filter(Boolean))];
const isTextConfigured = isSmsConfigured && teamPhones.length > 0;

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

/** Tells the team that a request came in through the contact form. Never throws. */
export async function notifyNewLead(lead: Lead): Promise<void> {
  if (!isAdminConfigured || (!isEmailConfigured && !isTextConfigured)) return;
  try {
    const recent = await createAdminClient()
      .from("ladoalado_leads")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
    const count = recent.count ?? 0;
    if (count > maxNoticesPerHour) {
      console.error(`notifyNewLead: ${count} requests in an hour, no notice sent for ${lead.id}.`);
      return;
    }
    const text = isTextConfigured && count <= maxTextsPerHour;
    if (isTextConfigured && !text) console.error(`notifyNewLead: ${count} requests in an hour, no text message for ${lead.id}.`);

    // Both leave together; one that fails does not stop the other.
    const results = await Promise.allSettled([
      isEmailConfigured ? emailAdministrators(lead) : null,
      text ? textTeam(lead) : null,
    ]);
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("notifyNewLead failed:", result.reason instanceof Error ? result.reason.message : result.reason);
      }
    }
  } catch (error) {
    console.error("notifyNewLead failed:", error instanceof Error ? error.message : error);
  }
}

/** The whole request, by e-mail, to every administrator. */
async function emailAdministrators(lead: Lead) {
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
  if (!sent) console.error(`notifyNewLead: the e-mail for ${lead.id} was not sent.`);
}

/**
 * A short text message: who asked, the number to call them back (a tap on an
 * iPhone), and where. The rest is in the e-mail. Short enough to fit in one
 * SMS (160 characters).
 */
async function textTeam(lead: Lead) {
  const name = lead.full_name.slice(0, 40);
  const where = `${zoneLabel(lead.zone)}${lead.fit === "waitlist" ? " (hors zone)" : ""}`;
  const sent = await sendSms(teamPhones, `Nouvelle demande ${site.name} : ${name}, ${lead.phone}, ${where}.`);
  if (!sent) console.error(`notifyNewLead: the text message for ${lead.id} was not sent.`);
}
