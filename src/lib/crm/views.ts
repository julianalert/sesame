import "server-only";
import {
  addDays,
  dayOf,
  formatDuration,
  formatLongDay,
  formatShortDay,
  isoToLocal,
  todayIso,
} from "@/i18n/format";
import type { AlertView } from "@/components/crm/alerts";
import type { ClientChoices, VisitChoices } from "@/components/crm/forms";
import type { ReportView } from "@/components/crm/report-card";
import type { TaskLinks } from "@/components/crm/tasks";
import type { VisitView } from "@/components/crm/visits";
import type { SearchEntry } from "@/components/crm/workspace";
import { KIND_COLOR } from "@/components/crm/ui";
import type { Encounter, Report } from "@/lib/types";
import { alertRules, severityColor, type Alert } from "./alerts";
import { frequencyOptions, mood, offerOptions, planOptions, serviceLabel, type Option } from "./labels";
import { clientPath, helperPath, leadPath, reportPath } from "./paths";
import type { Core } from "./store";
import { norm } from "./text";

/** What the pages build from the working set before handing it to the components. */

export const alertView = (alert: Alert): AlertView => ({
  key: alert.key,
  sev: alert.sev,
  icon: alertRules[alert.rule].icon,
  color: severityColor(alert.sev),
  title: alert.title,
  detail: alert.detail,
  href: alert.href,
  dismissed: alert.dismissed,
});

export function reportView(report: Report): ReportView {
  return {
    id: report.id,
    href: reportPath(report.id),
    day: formatLongDay(report.visit_date),
    clientId: report.client_id,
    clientName: report.client_name,
    helperName: report.companion_name,
    duration: report.duration_minutes ? formatDuration(report.duration_minutes) : null,
    mood: report.mood ? mood[report.mood] : null,
    services: report.services.map(serviceLabel),
    summary: report.summary,
    internalNote: report.internal_note,
    flagged: report.needs_attention,
    handled: Boolean(report.attention_handled_at),
    draft: report.status === "draft",
    canEdit: report.can_edit,
  };
}

/** The record each task is about: its client, or the request it follows. */
export function taskLinks(core: Core): TaskLinks {
  const clients = new Map(core.clients.map((c) => [c.id, c.full_name]));
  const leads = new Map(core.leads.map((l) => [l.id, l.full_name]));
  const links: TaskLinks = {};
  for (const task of core.tasks) {
    if (task.client_id && clients.has(task.client_id)) {
      links[task.id] = { href: clientPath(task.client_id), name: clients.get(task.client_id)!, color: KIND_COLOR.client };
    } else if (task.lead_id && leads.has(task.lead_id)) {
      links[task.id] = { href: leadPath(task.lead_id), name: leads.get(task.lead_id)!, color: KIND_COLOR.lead };
    }
  }
  return links;
}

export const helperOptions = (core: Core): Option[] =>
  core.companions.filter((k) => k.active).map((k) => ({ value: k.id, label: k.full_name }));

export const clientChoices = (core: Core): ClientChoices => ({
  offers: offerOptions,
  plans: planOptions,
  frequencies: frequencyOptions,
  helpers: helperOptions(core),
});

export function visitChoices(core: Core): VisitChoices {
  return {
    clients: core.clients
      .filter((c) => c.plan_status !== "cancelled")
      .map((c) => ({ id: c.id, name: c.full_name, helperId: c.companion_id, minutes: c.encounter_minutes })),
    helpers: helperOptions(core),
    defaultStart: `${addDays(todayIso(), 1)}T10:00`,
  };
}

/** A visit as the planning shows it. `withDay` on lists that are not grouped by day. */
export function visitView(encounter: Encounter, core: Core, now: number, withDay = false): VisitView {
  const report = core.reports.find((r) => r.encounter_id === encounter.id);
  return {
    id: encounter.id,
    startsAt: encounter.starts_at,
    minutes: encounter.actual_minutes ?? encounter.duration_minutes,
    status: encounter.status,
    activity: encounter.activity,
    place: encounter.meeting_place,
    client: { id: encounter.client_id, name: core.clients.find((c) => c.id === encounter.client_id)?.full_name ?? "Client" },
    helperId: encounter.companion_id,
    reportId: report?.id ?? null,
    past: new Date(encounter.starts_at).getTime() <= now,
    day: withDay ? formatShortDay(dayOf(encounter.starts_at)) : undefined,
  };
}

/** Everything the quick search (⌘K) can find. */
export function searchIndex(core: Core): SearchEntry[] {
  const blob = (...parts: Array<string | null | undefined>) => norm(parts.filter(Boolean).join(" "));
  return [
    ...core.clients.map((c) => ({
      key: `c${c.id}`,
      href: clientPath(c.id),
      name: c.full_name,
      kind: "Client",
      color: KIND_COLOR.client,
      blob: blob(c.full_name, c.phone, c.email, c.address, c.payer_name, c.payer_email),
    })),
    ...core.leads
      .filter((l) => !l.client_id)
      .map((l) => ({
        key: `l${l.id}`,
        href: leadPath(l.id),
        name: l.full_name,
        kind: "Demande",
        color: KIND_COLOR.lead,
        blob: blob(l.full_name, l.phone, l.email, l.beneficiary_name),
      })),
    ...core.companions.map((k) => ({
      key: `k${k.id}`,
      href: helperPath(k.id),
      name: k.full_name,
      kind: "Intervenant",
      color: KIND_COLOR.helper,
      blob: blob(k.full_name, k.phone, k.email),
    })),
  ];
}

/** Monday of the week a day falls in. */
export function weekStart(day: string) {
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

export { isoToLocal };
