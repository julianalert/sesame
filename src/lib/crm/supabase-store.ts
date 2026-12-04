import "server-only";
import { cache } from "react";
import { frequencyKeys, type FrequencyKey } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import type {
  AccountRecord,
  Agenda,
  AudienceData,
  Client,
  ClientReport,
  ClientRequest,
  Companion,
  Encounter,
  HelperClient,
  Lead,
  Note,
  Page,
  Report,
  ReportLite,
  Task,
} from "@/lib/types";
import { StoreError, type Core, type Identity, type StatsData, type Store } from "./store";

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

/** Rows of a read. A failed read is logged and shown as "nothing", never as a crash. */
function rows<T>(context: string, result: Result<unknown>): T[] {
  if (result.error) console.error(`${context} failed:`, result.error.message);
  return (result.data ?? []) as T[];
}

/** A write either worked or stops the action with a message for the user. */
function done(context: string, error: { message: string; code?: string } | null) {
  if (!error) return;
  console.error(`${context} failed:`, error.message);
  if (error.code === "23505" && context === "saveReport") {
    throw new StoreError("Un rapport existe déjà pour cette intervention.");
  }
  if (error.code === "42501") throw new StoreError("Vous n'avez pas le droit de faire cela.");
  if (error.message.includes("cannot remove yourself")) {
    throw new StoreError("Vous ne pouvez pas retirer votre propre accès.");
  }
  if (error.message.includes("invalid email")) throw new StoreError("Cette adresse e-mail n'est pas valide.");
  throw new StoreError("Enregistrement impossible pour le moment. Réessayez dans un instant.");
}

const page = <T,>(data: unknown): Page<T> => {
  const value = (data ?? {}) as Partial<Page<T>>;
  return { total: Number(value.total ?? 0), items: value.items ?? [] };
};

const daysAgo = (count: number) => new Date(Date.now() - count * 86_400_000).toISOString();

/** Quiz answer → client rhythm. Old answers map to their equivalent; "unsure" to none. */
function leadFrequency(rhythm: string): FrequencyKey | null {
  if (frequencyKeys.includes(rhythm as FrequencyKey)) return rhythm as FrequencyKey;
  if (rhythm === "two") return "biweekly";
  if (rhythm === "four") return "weekly";
  return null;
}

const core = cache(async (): Promise<Core> => {
  const sb = await createClient();
  const since = daysAgo(60);
  const [clients, companions, leads, tasks, requests, encounters, reports, dismissed] = await Promise.all([
    sb.from("ladoalado_clients").select("*").order("full_name"),
    sb.from("ladoalado_companions").select("*").order("full_name"),
    sb.from("ladoalado_leads").select("*").order("created_at", { ascending: false }).limit(1000),
    sb.from("ladoalado_tasks").select("*").or(`done.eq.false,done_at.gte.${daysAgo(30)}`).order("created_at"),
    sb.from("ladoalado_requests").select("*").order("created_at", { ascending: false }).limit(300),
    sb
      .from("ladoalado_encounters")
      .select("*")
      .gte("starts_at", since)
      .lte("starts_at", new Date(Date.now() + 90 * 86_400_000).toISOString())
      .order("starts_at"),
    sb
      .from("ladoalado_reports")
      .select("id, created_at, client_id, encounter_id, companion_id, visit_date, needs_attention, attention_handled_at, status")
      .or(`visit_date.gte.${since.slice(0, 10)},and(needs_attention.eq.true,attention_handled_at.is.null)`),
    sb.from("ladoalado_alert_dismissals").select("key"),
  ]);
  return {
    clients: rows<Client>("core.clients", clients),
    companions: rows<Companion>("core.companions", companions),
    leads: rows<Lead>("core.leads", leads),
    tasks: rows<Task>("core.tasks", tasks),
    requests: rows<ClientRequest>("core.requests", requests),
    encounters: rows<Encounter>("core.encounters", encounters),
    reports: rows<ReportLite>("core.reports", reports),
    dismissed: rows<{ key: string }>("core.dismissed", dismissed).map((row) => row.key),
  };
});

export const supabaseStore: Store = {
  async whoami() {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_whoami");
    if (error) {
      console.error("ladoalado_whoami failed:", error.message);
      // The function is created by the admin-space migration.
      return undefined;
    }
    return (data as Identity | null) ?? null;
  },

  core,

  async clientEncounters(clientId) {
    const sb = await createClient();
    return rows<Encounter>(
      "clientEncounters",
      await sb.from("ladoalado_encounters").select("*").eq("client_id", clientId).order("starts_at", { ascending: false }).limit(400),
    );
  },

  async clientRequests(clientId) {
    const sb = await createClient();
    return rows<ClientRequest>(
      "clientRequests",
      await sb.from("ladoalado_requests").select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
    );
  },

  async notes(target) {
    const sb = await createClient();
    const query = sb.from("ladoalado_notes").select("id, created_at, body").order("created_at", { ascending: false });
    return rows<Note>("notes", await (target.client_id ? query.eq("client_id", target.client_id) : query.eq("lead_id", target.lead_id ?? "")));
  },

  async stats(sinceIso) {
    const sb = await createClient();
    const [encounters, reports] = await Promise.all([
      sb
        .from("ladoalado_encounters")
        .select("id, starts_at, duration_minutes, actual_minutes, status, companion_id, client_id")
        .gte("starts_at", sinceIso)
        .lte("starts_at", new Date().toISOString()),
      sb.from("ladoalado_reports").select("visit_date, companion_id, encounter_id").gte("visit_date", sinceIso.slice(0, 10)),
    ]);
    return {
      encounters: rows<StatsData["encounters"][number]>("stats.encounters", encounters),
      reports: rows<StatsData["reports"][number]>("stats.reports", reports),
    };
  },

  async audience(fromIso, toIso) {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_audience", { p_from: fromIso, p_to: toIso });
    if (error) console.error("ladoalado_audience failed:", error.message);
    return error ? null : ((data as AudienceData | null) ?? null);
  },

  async admins() {
    const sb = await createClient();
    const [allowed, profiles] = await Promise.all([
      sb.from("ladoalado_staff_emails").select("email"),
      sb.from("ladoalado_profiles").select("email").eq("role", "staff"),
    ]);
    const signedIn = new Set(rows<{ email: string }>("admins.profiles", profiles).map((row) => row.email));
    const emails = new Set([...rows<{ email: string }>("admins.allowed", allowed).map((row) => row.email), ...signedIn]);
    return [...emails].sort().map((email) => ({ email, signedIn: signedIn.has(email) }));
  },

  async reports(query) {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_team_reports", {
      p_id: query.id ?? null,
      p_client_id: query.clientId ?? null,
      p_companion_id: query.companionId ?? null,
      p_flagged: query.flagged ?? false,
      p_limit: query.limit ?? 20,
      p_offset: query.offset ?? 0,
    });
    if (error) console.error("ladoalado_team_reports failed:", error.message);
    return page<Report>(data);
  },

  async agenda() {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_companion_agenda");
    if (error) console.error("ladoalado_companion_agenda failed:", error.message);
    return (data as Agenda | null) ?? null;
  },

  async helperClient(clientId) {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_companion_client", { p_client_id: clientId });
    if (error) console.error("ladoalado_companion_client failed:", error.message);
    return (data as HelperClient | null) ?? null;
  },

  async myAccount() {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_my_account");
    if (error) console.error("ladoalado_my_account failed:", error.message);
    return { records: (data ?? []) as AccountRecord[], failed: Boolean(error) };
  },

  async myReports(clientId, limit, offset) {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_my_reports", {
      p_client_id: clientId,
      p_limit: limit,
      p_offset: offset,
    });
    // Before the migration is run the function does not exist: the page simply shows no report.
    if (error) console.error("ladoalado_my_reports failed:", error.message);
    return page<ClientReport>(data);
  },

  async saveClient(id, values) {
    const sb = await createClient();
    if (id) {
      done("saveClient", (await sb.from("ladoalado_clients").update(values).eq("id", id)).error);
      return id;
    }
    const { data, error } = await sb.from("ladoalado_clients").insert({ ...values, locale: "fr" }).select("id").single();
    done("saveClient", error ?? (data ? null : { message: "no row" }));
    return data!.id as string;
  },

  async convertLead(id) {
    const sb = await createClient();
    const { data } = await sb.from("ladoalado_leads").select("*").eq("id", id).single();
    const lead = data as Lead | null;
    if (!lead) throw new StoreError("Cette demande n'existe plus.");
    if (lead.client_id) return lead.client_id;

    const forSelf = lead.requester_type === "self";
    const created = await sb
      .from("ladoalado_clients")
      .insert({
        full_name: forSelf ? lead.full_name : (lead.beneficiary_name ?? lead.full_name),
        phone: forSelf ? lead.phone : null,
        email: forSelf ? lead.email : null,
        payer_name: forSelf ? null : lead.full_name,
        payer_phone: forSelf ? null : lead.phone,
        payer_email: forSelf ? null : lead.email,
        // Every client starts with a first meeting; what they asked for in the
        // contact form is kept as a starting point.
        plan: "discovery",
        offer: lead.offer && lead.offer !== "unsure" ? lead.offer : null,
        frequency: leadFrequency(lead.rhythm),
        preferences: lead.activity_other,
        locale: "fr",
      })
      .select("id")
      .single();
    done("convertLead", created.error ?? (created.data ? null : { message: "no row" }));
    const clientId = created.data!.id as string;

    const status = lead.status === "new" || lead.status === "contacted" ? "discovery_booked" : lead.status;
    await sb.from("ladoalado_leads").update({ client_id: clientId, status }).eq("id", id);
    await sb.from("ladoalado_notes").update({ client_id: clientId }).eq("lead_id", id);
    await sb.from("ladoalado_tasks").update({ client_id: clientId }).eq("lead_id", id);
    return clientId;
  },

  async setLeadStatus(id, status) {
    const sb = await createClient();
    done("setLeadStatus", (await sb.from("ladoalado_leads").update({ status }).eq("id", id)).error);
  },

  async addNote(target, body, authorId) {
    const sb = await createClient();
    done(
      "addNote",
      (
        await sb.from("ladoalado_notes").insert({
          body,
          author_id: authorId,
          client_id: target.client_id ?? null,
          lead_id: target.lead_id ?? null,
        })
      ).error,
    );
  },

  async addEncounters(list) {
    const sb = await createClient();
    done("addEncounters", (await sb.from("ladoalado_encounters").insert(list)).error);
  },

  async updateEncounter(id, patch) {
    const sb = await createClient();
    done("updateEncounter", (await sb.from("ladoalado_encounters").update(patch).eq("id", id)).error);
  },

  async deleteEncounter(id) {
    const sb = await createClient();
    done("deleteEncounter", (await sb.from("ladoalado_encounters").delete().eq("id", id)).error);
  },

  async saveCompanion(id, values) {
    const sb = await createClient();
    if (id) {
      done("saveCompanion", (await sb.from("ladoalado_companions").update(values).eq("id", id)).error);
      return id;
    }
    const { data, error } = await sb.from("ladoalado_companions").insert(values).select("id").single();
    done("saveCompanion", error ?? (data ? null : { message: "no row" }));
    return data!.id as string;
  },

  async closeRequest(id) {
    const sb = await createClient();
    done("closeRequest", (await sb.from("ladoalado_requests").update({ status: "done" }).eq("id", id)).error);
  },

  async addTask(values, authorId) {
    const sb = await createClient();
    done("addTask", (await sb.from("ladoalado_tasks").insert({ ...values, created_by: authorId })).error);
  },

  async setTaskDone(id, isDone) {
    const sb = await createClient();
    done(
      "setTaskDone",
      (
        await sb
          .from("ladoalado_tasks")
          .update({ done: isDone, done_at: isDone ? new Date().toISOString() : null })
          .eq("id", id)
      ).error,
    );
  },

  async deleteTask(id) {
    const sb = await createClient();
    done("deleteTask", (await sb.from("ladoalado_tasks").delete().eq("id", id)).error);
  },

  async dismissAlert(key, userId) {
    const sb = await createClient();
    done(
      "dismissAlert",
      (await sb.from("ladoalado_alert_dismissals").upsert({ key, dismissed_by: userId }, { onConflict: "key" })).error,
    );
  },

  async restoreAlert(key) {
    const sb = await createClient();
    done("restoreAlert", (await sb.from("ladoalado_alert_dismissals").delete().eq("key", key)).error);
  },

  async saveReport(input) {
    const sb = await createClient();
    const { data, error } = await sb.rpc("ladoalado_save_report", {
      p_id: input.id,
      p_client_id: input.clientId,
      p_encounter_id: input.encounterId,
      p_companion_id: input.companionId,
      p_visit_date: input.visitDate,
      p_duration_minutes: input.durationMinutes,
      p_services: input.services,
      p_mood: input.mood,
      p_summary: input.summary,
      p_internal_note: input.internalNote,
      p_needs_attention: input.needsAttention,
      p_publish: input.publish,
    });
    done("saveReport", error);
    return data as string;
  },

  async deleteReport(id) {
    const sb = await createClient();
    done("deleteReport", (await sb.from("ladoalado_reports").delete().eq("id", id)).error);
  },

  async handleAttention(id) {
    const sb = await createClient();
    done(
      "handleAttention",
      (await sb.from("ladoalado_reports").update({ attention_handled_at: new Date().toISOString() }).eq("id", id)).error,
    );
  },

  async setStaff(email, staff) {
    const sb = await createClient();
    done("setStaff", (await sb.rpc("ladoalado_set_staff", { p_email: email, p_staff: staff })).error);
  },
};
