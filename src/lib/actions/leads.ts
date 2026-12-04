"use server";

import { after } from "next/server";
import { getService } from "@/content/services";
import { recordEvent } from "@/lib/audience";
import { notifyNewLead } from "@/lib/notify";
import { computeFit, leadSchema, type Fit } from "@/lib/quiz";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/server";
import type { Lead } from "@/lib/types";

export type SubmitLeadResult =
  | { ok: true; fit: Fit }
  | { ok: false; error: "invalid" | "not_configured" | "server" };

export async function submitLead(input: unknown): Promise<SubmitLeadResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const lead = parsed.data;

  // Services are checked here rather than in the schema, which is shared with
  // the browser and must not carry the content files.
  if (lead.activities.some((key) => !getService(key))) return { ok: false, error: "invalid" };

  const fit = computeFit(lead.zone, lead.mobility);

  // A filled honeypot means a bot: answer as if it worked, store nothing.
  if (lead.website) return { ok: true, fit };

  if (!isAdminConfigured) {
    console.error("submitLead: Supabase keys are missing, the lead was not stored.");
    // Visitors only ever see the setup hint on a developer's machine.
    return { ok: false, error: process.env.NODE_ENV === "production" ? "server" : "not_configured" };
  }

  const { data: stored, error } = await createAdminClient()
    .from("ladoalado_leads")
    .insert({
      status: fit === "waitlist" ? "waitlist" : "new",
      fit,
      locale: "fr",
      requester_type: lead.who,
      full_name: lead.name,
      phone: lead.phone,
      email: lead.email || null,
      contact_method: lead.method,
      beneficiary_name: lead.who === "self" ? null : lead.beneficiaryName,
      beneficiary_aware: lead.who === "self" ? null : lead.beneficiaryAware,
      offer: lead.offer,
      activities: lead.activities,
      activity_other: lead.activityOther,
      zone: lead.zone,
      mobility: lead.mobility,
      rhythm: lead.rhythm,
      time_prefs: lead.timePrefs,
      message: lead.message,
      source: lead.source,
    })
    .select()
    .single();

  if (error) {
    console.error("submitLead failed:", error.message);
    return { ok: false, error: "server" };
  }
  await recordEvent({ name: "lead" });
  // The administrators get an e-mail, once the visitor has their answer.
  if (stored) after(() => notifyNewLead(stored as Lead));
  return { ok: true, fit };
}
