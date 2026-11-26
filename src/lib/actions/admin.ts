"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { localToIso } from "@/i18n/format";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { frequencyKeys, site, type FrequencyKey } from "@/lib/site";
import { encounterStatuses, leadStatuses, planStatuses, plans, type Lead } from "@/lib/types";

/**
 * Every action re-checks the session. The database enforces the same rule
 * through RLS, so a forged request cannot write even if this check were skipped.
 */
async function staff() {
  const user = await getSessionUser();
  if (!user || user.role !== "staff") throw new Error("Not authorized");
  return { user, supabase: await createClient() };
}

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const nullable = (formData: FormData, key: string) => text(formData, key) || null;
const oneOf = <T extends string>(value: string, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

/** Quiz answer → client rhythm. Old answers map to their equivalent; "unsure" to none. */
function leadFrequency(rhythm: string): FrequencyKey | null {
  if (frequencyKeys.includes(rhythm as FrequencyKey)) return rhythm as FrequencyKey;
  if (rhythm === "two") return "biweekly";
  if (rhythm === "four") return "weekly";
  return null;
}

function fail(context: string, message: string): never {
  console.error(`${context} failed:`, message);
  throw new Error(`${context} failed`);
}

export async function updateLeadStatus(formData: FormData) {
  const { supabase } = await staff();
  const { error } = await supabase
    .from("ladoalado_leads")
    .update({ status: oneOf(text(formData, "status"), leadStatuses, "new") })
    .eq("id", text(formData, "id"));
  if (error) fail("updateLeadStatus", error.message);
  refresh();
}

export async function addNote(formData: FormData) {
  const { supabase, user } = await staff();
  const body = text(formData, "body");
  if (!body) return;
  const { error } = await supabase.from("ladoalado_notes").insert({
    body: body.slice(0, 4000),
    author_id: user.id,
    lead_id: nullable(formData, "lead_id"),
    client_id: nullable(formData, "client_id"),
  });
  if (error) fail("addNote", error.message);
  refresh();
}

/** Creates the client record from the quiz answers and links the lead to it. */
export async function convertLead(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");

  const { data } = await supabase.from("ladoalado_leads").select("*").eq("id", id).single();
  const lead = data as Lead | null;
  if (!lead) fail("convertLead", "lead not found");
  if (lead.client_id) redirect(`/admin/clients/${lead.client_id}`);

  const forSelf = lead.requester_type === "self";
  const { data: client, error } = await supabase
    .from("ladoalado_clients")
    .insert({
      full_name: forSelf ? lead.full_name : (lead.beneficiary_name ?? lead.full_name),
      phone: forSelf ? lead.phone : null,
      email: forSelf ? lead.email : null,
      payer_name: forSelf ? null : lead.full_name,
      payer_phone: forSelf ? null : lead.phone,
      payer_email: forSelf ? null : lead.email,
      // Every client starts with the free first meeting; the rhythm they asked
      // for in the quiz is kept as a starting point for the plan.
      plan: "discovery",
      frequency: leadFrequency(lead.rhythm),
      preferences: lead.activity_other,
      locale: "fr",
    })
    .select("id")
    .single();
  if (error || !client) fail("convertLead", error?.message ?? "no client");

  const nextStatus = lead.status === "new" || lead.status === "contacted" ? "discovery_booked" : lead.status;
  await supabase.from("ladoalado_leads").update({ client_id: client.id, status: nextStatus }).eq("id", id);
  await supabase.from("ladoalado_notes").update({ client_id: client.id }).eq("lead_id", id);

  redirect(`/admin/clients/${client.id}`);
}

export async function saveClient(formData: FormData) {
  const { supabase } = await staff();
  const id = text(formData, "id");
  const fullName = text(formData, "full_name");
  if (!fullName) return;

  const values = {
    full_name: fullName,
    phone: nullable(formData, "phone"),
    email: nullable(formData, "email")?.toLowerCase() ?? null,
    address: nullable(formData, "address"),
    payer_name: nullable(formData, "payer_name"),
    payer_email: nullable(formData, "payer_email")?.toLowerCase() ?? null,
    payer_phone: nullable(formData, "payer_phone"),
    plan: oneOf(text(formData, "plan"), plans, "none"),
    plan_status: oneOf(text(formData, "plan_status"), planStatuses, "active"),
    plan_started_at: nullable(formData, "plan_started_at"),
    frequency: frequencyKeys.includes(text(formData, "frequency") as FrequencyKey)
      ? (text(formData, "frequency") as FrequencyKey)
      : null,
    encounter_minutes: Math.min(
      Math.max(Math.round(Number(text(formData, "encounter_minutes"))) || site.encounterMinutes, 15),
      240,
    ),
    monthly_price: text(formData, "monthly_price") === "" ? null : Math.max(Number(text(formData, "monthly_price")) || 0, 0),
    companion_id: nullable(formData, "companion_id"),
    preferences: nullable(formData, "preferences"),
    emergency_contact_name: nullable(formData, "emergency_contact_name"),
    emergency_contact_phone: nullable(formData, "emergency_contact_phone"),
  };

  if (id) {
    const { error } = await supabase.from("ladoalado_clients").update(values).eq("id", id);
    if (error) fail("saveClient", error.message);
    refresh();
    return;
  }

  const { data, error } = await supabase.from("ladoalado_clients").insert(values).select("id").single();
  if (error || !data) fail("saveClient", error?.message ?? "no client");
  redirect(`/admin/clients/${data.id}`);
}

export async function scheduleEncounter(formData: FormData) {
  const { supabase } = await staff();
  const startsAt = localToIso(text(formData, "starts_at"));
  const clientId = text(formData, "client_id");
  if (!startsAt || !clientId) return;

  const { error } = await supabase.from("ladoalado_encounters").insert({
    client_id: clientId,
    companion_id: nullable(formData, "companion_id"),
    starts_at: startsAt,
    duration_minutes: Number(text(formData, "duration_minutes")) || 45,
    activity: nullable(formData, "activity"),
    meeting_place: nullable(formData, "meeting_place"),
  });
  if (error) fail("scheduleEncounter", error.message);
  refresh();
}

export async function updateEncounter(formData: FormData) {
  const { supabase } = await staff();
  const minutes = Number(text(formData, "actual_minutes"));
  const { error } = await supabase
    .from("ladoalado_encounters")
    .update({
      status: oneOf(text(formData, "status"), encounterStatuses, "scheduled"),
      actual_minutes: minutes > 0 ? Math.round(minutes) : null,
    })
    .eq("id", text(formData, "id"));
  if (error) fail("updateEncounter", error.message);
  refresh();
}

export async function saveCompanion(formData: FormData) {
  const { supabase } = await staff();
  const fullName = text(formData, "full_name");
  if (!fullName) return;
  const { error } = await supabase.from("ladoalado_companions").insert({
    full_name: fullName,
    phone: nullable(formData, "phone"),
    email: nullable(formData, "email"),
    bio: nullable(formData, "bio"),
  });
  if (error) fail("saveCompanion", error.message);
  refresh();
}

export async function setCompanionActive(formData: FormData) {
  const { supabase } = await staff();
  const { error } = await supabase
    .from("ladoalado_companions")
    .update({ active: text(formData, "active") === "true" })
    .eq("id", text(formData, "id"));
  if (error) fail("setCompanionActive", error.message);
  refresh();
}

export async function closeRequest(formData: FormData) {
  const { supabase } = await staff();
  const { error } = await supabase.from("ladoalado_requests").update({ status: "done" }).eq("id", text(formData, "id"));
  if (error) fail("closeRequest", error.message);
  refresh();
}
