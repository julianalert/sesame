"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { offerSlugs } from "@/content/offers";
import { serviceSlugs } from "@/content/services";
import { localToIso } from "@/i18n/format";
import { demoRoleCookie, isDemo } from "@/lib/crm/demo";
import { getCrmSession, type CrmUser } from "@/lib/crm/session";
import {
  getStore,
  StoreError,
  type ClientValues,
  type CompanionValues,
  type EncounterPatch,
  type NoteTarget,
} from "@/lib/crm/store";
import { frequencyKeys, site } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient as createSupabase } from "@/lib/supabase/server";
import { encounterStatuses, leadStatuses, moods, planStatuses, plans, type LeadStatus } from "@/lib/types";

/**
 * Actions of the admin space. Each one checks the session again, and the
 * database enforces the same rules (row-level security for staff tables, the
 * SECURITY DEFINER functions for helpers): a forged request cannot write.
 *
 * They return `{ error }` instead of throwing, because the message of a
 * thrown error does not reach the browser in production.
 */
export type ActionResult = { error?: string; id?: string };

const forbidden = "Vous n'avez pas le droit de faire cela.";

async function act(
  who: "staff" | "team",
  work: (ctx: { user: CrmUser; store: Awaited<ReturnType<typeof getStore>> }) => Promise<string | void>,
): Promise<ActionResult> {
  const session = await getCrmSession();
  if (session.status !== "ok" || (who === "staff" && !session.user.isStaff)) return { error: forbidden };
  try {
    const id = await work({ user: session.user, store: await getStore() });
    refresh();
    return id ? { id } : {};
  } catch (error) {
    if (error instanceof StoreError) return { error: error.message };
    console.error("crm action failed:", error);
    return { error: "Enregistrement impossible pour le moment. Réessayez dans un instant." };
  }
}

// ───────────── Cleaning what the browser sends ─────────────

const str = (value: unknown, max: number) => {
  const text = typeof value === "string" ? value.trim().slice(0, max) : "";
  return text || null;
};
const oneOf = <T extends string>(value: unknown, options: readonly T[]): T | null =>
  options.includes(value as T) ? (value as T) : null;
const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const whole = (value: unknown, min: number, max: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && value !== "" && value !== null ? Math.min(Math.max(n, min), max) : null;
};

function email(value: unknown) {
  const text = str(value, 200)?.toLowerCase() ?? null;
  if (text && !isEmail(text)) throw new StoreError("Cette adresse e-mail n'est pas valide.");
  return text;
}

/** Keeps the known fields of a client and puts each in its stored form. */
function cleanClient(input: Record<string, unknown>): ClientValues {
  const out: ClientValues = {};
  const has = (key: string) => key in input;
  if (has("full_name")) {
    const name = str(input.full_name, 120);
    if (!name) throw new StoreError("Le nom ne peut pas être vide.");
    out.full_name = name;
  }
  for (const key of ["phone", "payer_phone", "emergency_contact_phone"] as const) {
    if (has(key)) out[key] = str(input[key], 40);
  }
  for (const key of ["payer_name", "emergency_contact_name"] as const) {
    if (has(key)) out[key] = str(input[key], 120);
  }
  if (has("email")) out.email = email(input.email);
  if (has("payer_email")) out.payer_email = email(input.payer_email);
  if (has("address")) out.address = str(input.address, 300);
  if (has("access_notes")) out.access_notes = str(input.access_notes, 1000);
  if (has("preferences")) out.preferences = str(input.preferences, 2000);
  if (has("offer")) out.offer = oneOf(input.offer, offerSlugs);
  if (has("plan")) out.plan = oneOf(input.plan, plans) ?? "none";
  if (has("plan_status")) out.plan_status = oneOf(input.plan_status, planStatuses) ?? "active";
  if (has("plan_started_at")) out.plan_started_at = isDay(input.plan_started_at) ? input.plan_started_at : null;
  if (has("frequency")) out.frequency = oneOf(input.frequency, frequencyKeys);
  if (has("encounter_minutes")) out.encounter_minutes = whole(input.encounter_minutes, 15, 240) ?? site.encounterMinutes;
  if (has("monthly_price")) {
    const price = Number(String(input.monthly_price ?? "").replace(",", "."));
    out.monthly_price = input.monthly_price === "" || input.monthly_price === null || !Number.isFinite(price) ? null : Math.max(price, 0);
  }
  if (has("companion_id")) out.companion_id = str(input.companion_id, 60);
  if (has("share_reports_with_payer")) out.share_reports_with_payer = input.share_reports_with_payer === true;
  return out;
}

function cleanCompanion(input: Record<string, unknown>): CompanionValues {
  const out: CompanionValues = {};
  if ("full_name" in input) {
    const name = str(input.full_name, 120);
    if (!name) throw new StoreError("Le nom ne peut pas être vide.");
    out.full_name = name;
  }
  if ("phone" in input) out.phone = str(input.phone, 40);
  if ("email" in input) out.email = email(input.email);
  if ("bio" in input) out.bio = str(input.bio, 1000);
  if ("active" in input) out.active = input.active === true;
  return out;
}

// ───────────── Clients, requests, helpers ─────────────

export async function createClientRecord(input: Record<string, unknown>) {
  return act("staff", async ({ store }) => {
    const values = cleanClient(input);
    if (!values.full_name) throw new StoreError("Indiquez le nom du client.");
    return store.saveClient(null, values);
  });
}

export async function updateClient(id: string, input: Record<string, unknown>) {
  return act("staff", async ({ store }) => void (await store.saveClient(id, cleanClient(input))));
}

export async function setLeadStatus(id: string, status: LeadStatus) {
  return act("staff", ({ store }) => store.setLeadStatus(id, oneOf(status, leadStatuses) ?? "new"));
}

/** Creates the client record from the answers of the contact form and links the request to it. */
export async function convertLead(id: string) {
  return act("staff", ({ store }) => store.convertLead(id));
}

export async function addNote(target: NoteTarget, body: string) {
  return act("staff", async ({ store, user }) => {
    const text = str(body, 4000);
    if (!text || (!target.client_id && !target.lead_id)) return;
    await store.addNote(target.client_id ? { client_id: target.client_id } : { lead_id: target.lead_id }, text, user.id);
  });
}

export async function closeRequest(id: string) {
  return act("staff", ({ store }) => store.closeRequest(id));
}

export async function createHelper(input: Record<string, unknown>) {
  return act("staff", async ({ store }) => {
    const values = cleanCompanion(input);
    if (!values.full_name) throw new StoreError("Indiquez le nom de l'intervenant.");
    return store.saveCompanion(null, values);
  });
}

export async function updateHelper(id: string, input: Record<string, unknown>) {
  return act("staff", async ({ store }) => void (await store.saveCompanion(id, cleanCompanion(input))));
}

// ───────────── Visits ─────────────

export type VisitPlan = {
  clientId: string;
  companionId: string | null;
  /** `datetime-local` value, read as French time. */
  startsAt: string;
  minutes: number;
  activity: string;
  place: string;
  /** The same visit every week, this many times in all (1 = once). */
  weeks: number;
};

export async function planVisits(plan: VisitPlan) {
  return act("staff", async ({ store }) => {
    const first = localToIso(plan.startsAt);
    if (!plan.clientId || !first) throw new StoreError("Choisissez le client, la date et l'heure.");
    const weeks = whole(plan.weeks, 1, 26) ?? 1;
    const [day, time] = plan.startsAt.split("T");
    const [y, m, d] = day.split("-").map(Number);
    await store.addEncounters(
      Array.from({ length: weeks }, (_, i) => {
        // Same wall-clock time every week, even across a change of clock.
        const date = new Date(Date.UTC(y, m - 1, d + 7 * i)).toISOString().slice(0, 10);
        return {
          client_id: plan.clientId,
          companion_id: plan.companionId || null,
          starts_at: localToIso(`${date}T${time}`)!,
          duration_minutes: whole(plan.minutes, 15, 720) ?? site.encounterMinutes,
          activity: str(plan.activity, 200),
          meeting_place: str(plan.place, 200),
        };
      }),
    );
  });
}

export async function updateVisit(id: string, input: Record<string, unknown>) {
  return act("staff", async ({ store }) => {
    const patch: EncounterPatch = {};
    if ("status" in input) patch.status = oneOf(input.status, encounterStatuses) ?? "scheduled";
    if ("actual_minutes" in input) patch.actual_minutes = whole(input.actual_minutes, 1, 1440);
    if ("companion_id" in input) patch.companion_id = str(input.companion_id, 60);
    await store.updateEncounter(id, patch);
  });
}

export async function deleteVisit(id: string) {
  return act("staff", ({ store }) => store.deleteEncounter(id));
}

// ───────────── Tasks and alerts ─────────────

export async function addTask(input: { title: string; due: string | null; clientId?: string | null; leadId?: string | null }) {
  return act("staff", async ({ store, user }) => {
    const title = str(input.title, 300);
    if (!title) return;
    await store.addTask(
      { title, due: isDay(input.due) ? input.due : null, client_id: input.clientId || null, lead_id: input.leadId || null },
      user.id,
    );
  });
}

export async function setTaskDone(id: string, done: boolean) {
  return act("staff", ({ store }) => store.setTaskDone(id, done === true));
}

export async function deleteTask(id: string) {
  return act("staff", ({ store }) => store.deleteTask(id));
}

export async function dismissAlert(key: string) {
  return act("staff", async ({ store, user }) => {
    if (typeof key !== "string" || key.length < 3 || key.length > 200) return;
    await store.dismissAlert(key, user.id);
  });
}

export async function restoreAlert(key: string) {
  return act("staff", ({ store }) => store.restoreAlert(key));
}

// ───────────── Reports ─────────────

export type ReportForm = {
  id: string | null;
  clientId: string | null;
  encounterId: string | null;
  companionId: string | null;
  visitDate: string;
  durationMinutes: number | string | null;
  services: string[];
  mood: string | null;
  summary: string;
  internalNote: string;
  needsAttention: boolean;
  publish: boolean;
};

/** Staff and helpers. The database decides whether this helper may write this report. */
export async function saveReport(form: ReportForm) {
  return act("team", async ({ store }) => {
    const summary = str(form.summary, 6000);
    if (!summary) throw new StoreError("Écrivez le rapport avant de l'enregistrer.");
    if (!form.id && !form.encounterId && !form.clientId) throw new StoreError("Choisissez le client.");
    return store.saveReport({
      id: form.id || null,
      clientId: form.clientId || null,
      encounterId: form.encounterId || null,
      companionId: form.companionId || null,
      visitDate: isDay(form.visitDate) ? form.visitDate : null,
      durationMinutes: whole(form.durationMinutes, 5, 1440),
      services: (Array.isArray(form.services) ? form.services : []).filter((slug) =>
        (serviceSlugs as readonly string[]).includes(slug),
      ),
      mood: oneOf(form.mood, moods),
      summary,
      internalNote: str(form.internalNote, 4000),
      needsAttention: form.needsAttention === true,
      publish: form.publish !== false,
    });
  });
}

export async function deleteReport(id: string) {
  return act("staff", ({ store }) => store.deleteReport(id));
}

/** Staff looked at what the helper flagged: the alert closes. */
export async function handleAttention(id: string) {
  return act("staff", ({ store }) => store.handleAttention(id));
}

// ───────────── Access ─────────────

export async function setStaff(address: string, staff: boolean) {
  return act("staff", async ({ store }) => {
    const value = str(address, 200)?.toLowerCase();
    if (!value || !isEmail(value)) throw new StoreError("Cette adresse e-mail n'est pas valide.");
    await store.setStaff(value, staff === true);
  });
}

/*
 * Neither action below redirects: a redirect from a Server Action is rendered
 * without going through `src/proxy.ts`, so on the admin host "/" would show
 * the public home page. The buttons load the next page themselves.
 */
export async function signOutCrm() {
  if (!isDemo && isSupabaseConfigured) {
    const supabase = await createSupabase();
    await supabase.auth.signOut();
  }
}

/** Demo mode only: look at the space as an administrator or as a helper. */
export async function setDemoRole(role: "admin" | "helper") {
  if (!isDemo) return;
  (await cookies()).set(demoRoleCookie, role === "helper" ? "helper" : "admin", { path: "/" });
}
