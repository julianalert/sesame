import { dayOf, daysFromToday, formatRelativeDay, formatShortDateTime, todayIso } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { clientPath, crm, leadPath, newReportPath, reportPath } from "./paths";
import type { Core } from "./store";

/**
 * Alerts are worked out from the data each time a page is shown: an alert
 * exists as long as the situation does, and goes away by itself once it is
 * dealt with. Nothing is stored, except the ones the team chose to ignore.
 */
export type Severity = "crit" | "serious" | "warn" | "info";

export type Alert = {
  /** "<rule>:<record id>": what the team ignores. */
  key: string;
  rule: AlertRule;
  sev: Severity;
  title: string;
  detail: string;
  href: string;
  clientId: string | null;
  /** When the situation started, to sort the most recent first. */
  since: string;
  dismissed: boolean;
};

export const severities: Array<{ sev: Severity; label: string; color: string }> = [
  { sev: "crit", label: "Urgent", color: "var(--crit)" },
  { sev: "serious", label: "Important", color: "var(--serious)" },
  { sev: "warn", label: "À surveiller", color: "var(--warn)" },
  { sev: "info", label: "Pour info", color: "var(--c1)" },
];
export const severityColor = (sev: Severity) => severities.find((s) => s.sev === sev)?.color ?? "var(--fg3)";

/** The rules, as explained on the alerts page. */
export const alertRules = {
  lead_waiting: { sev: "crit", icon: "inbox", label: "Demande de contact sans réponse depuis plus de 24 heures." },
  request_waiting: { sev: "crit", icon: "note", label: "Demande d'un client en attente depuis plus de 48 heures (importante avant)." },
  task_overdue: { sev: "crit", icon: "check", label: "Tâche dont l'échéance est dépassée." },
  report_flagged: { sev: "serious", icon: "flag", label: "Un intervenant a signalé un point d'attention dans son rapport." },
  encounter_unassigned: { sev: "serious", icon: "team", label: "Intervention prévue dans les 7 jours sans intervenant." },
  encounter_unclosed: { sev: "serious", icon: "clock", label: "Intervention passée ni réalisée ni annulée, et sans rapport." },
  report_missing: { sev: "warn", icon: "doc", label: "Intervention réalisée depuis plus de 24 heures sans rapport." },
  client_no_next: { sev: "warn", icon: "calendar", label: "Client régulier actif sans aucune intervention planifiée." },
  client_no_companion: { sev: "warn", icon: "user", label: "Client régulier actif sans intervenant attitré." },
  client_no_emergency: { sev: "info", icon: "phone", label: "Client actif sans personne à prévenir." },
} as const satisfies Record<string, { sev: Severity; icon: string; label: string }>;
export type AlertRule = keyof typeof alertRules;

const rank: Record<Severity, number> = { crit: 0, serious: 1, warn: 2, info: 3 };
const hour = 3_600_000;

function age(iso: string, now: number) {
  const hours = Math.floor((now - new Date(iso).getTime()) / hour);
  if (hours < 1) return "à l'instant";
  if (hours < 24) return `il y a ${hours} h`;
  return `il y a ${Math.floor(hours / 24)} j`;
}

/** Every alert the data calls for, the most urgent first. Ignored ones are included, marked. */
export function computeAlerts(core: Core, now = new Date()): Alert[] {
  const time = now.getTime();
  const today = todayIso(now);
  const clients = new Map(core.clients.map((c) => [c.id, c]));
  const companions = new Map(core.companions.map((k) => [k.id, k]));
  const reported = new Set(core.reports.map((r) => r.encounter_id).filter(Boolean));
  const dismissed = new Set(core.dismissed);
  const out: Alert[] = [];

  const add = (
    rule: AlertRule,
    id: string,
    alert: Pick<Alert, "title" | "detail" | "href" | "since"> & { clientId?: string | null; sev?: Severity },
  ) => {
    const key = `${rule}:${id}`;
    out.push({
      key,
      rule,
      sev: alert.sev ?? alertRules[rule].sev,
      title: alert.title,
      detail: alert.detail,
      href: alert.href,
      since: alert.since,
      clientId: alert.clientId ?? null,
      dismissed: dismissed.has(key),
    });
  };

  for (const lead of core.leads) {
    if (lead.status !== "new" || time - new Date(lead.created_at).getTime() < 24 * hour) continue;
    add("lead_waiting", lead.id, {
      title: `Demande sans réponse : ${lead.full_name}`,
      detail: `Reçue ${age(lead.created_at, time)}`,
      href: leadPath(lead.id),
      since: lead.created_at,
    });
  }

  for (const request of core.requests) {
    if (request.status !== "open") continue;
    const late = time - new Date(request.created_at).getTime() >= 48 * hour;
    add("request_waiting", request.id, {
      sev: late ? "crit" : "serious",
      title: `Demande de ${clients.get(request.client_id)?.full_name ?? "client"} : ${dict.account.request.kinds[request.kind].toLocaleLowerCase("fr")}`,
      detail: [`Envoyée ${age(request.created_at, time)}`, request.preferred_time].filter(Boolean).join(" · "),
      href: `${clientPath(request.client_id)}?onglet=suivi`,
      since: request.created_at,
      clientId: request.client_id,
    });
  }

  for (const task of core.tasks) {
    if (task.done || !task.due || task.due >= today) continue;
    add("task_overdue", task.id, {
      title: `Tâche en retard : ${task.title}`,
      detail: `Échéance ${formatRelativeDay(task.due, today)}`,
      href: crm.tasks,
      since: `${task.due}T00:00:00Z`,
      clientId: task.client_id,
    });
  }

  for (const report of core.reports) {
    if (!report.needs_attention || report.attention_handled_at) continue;
    add("report_flagged", report.id, {
      title: `Point d'attention signalé : ${clients.get(report.client_id)?.full_name ?? "client"}`,
      detail: [
        `Rapport du ${formatRelativeDay(report.visit_date, today)}`,
        report.companion_id && companions.get(report.companion_id)?.full_name,
      ]
        .filter(Boolean)
        .join(" · "),
      href: reportPath(report.id),
      since: report.created_at,
      clientId: report.client_id,
    });
  }

  for (const encounter of core.encounters) {
    const start = new Date(encounter.starts_at).getTime();
    const end = start + encounter.duration_minutes * 60_000;
    const name = clients.get(encounter.client_id)?.full_name ?? "client";
    const helper = encounter.companion_id ? companions.get(encounter.companion_id)?.full_name : null;
    const when = formatShortDateTime(encounter.starts_at);

    if (encounter.status === "scheduled" && !encounter.companion_id && start > time && start - time < 7 * 24 * hour) {
      add("encounter_unassigned", encounter.id, {
        title: `Intervention sans intervenant : ${name}`,
        detail: when,
        href: `${clientPath(encounter.client_id)}?onglet=interventions`,
        since: encounter.starts_at,
        clientId: encounter.client_id,
      });
    }
    if (reported.has(encounter.id)) continue;
    if (encounter.status === "scheduled" && time - end > 3 * hour) {
      add("encounter_unclosed", encounter.id, {
        title: `Intervention à clôturer : ${name}`,
        detail: [when, helper].filter(Boolean).join(" · "),
        href: `${crm.planning}?vue=a-cloturer`,
        since: encounter.starts_at,
        clientId: encounter.client_id,
      });
    }
    if (encounter.status === "completed" && time - end > 24 * hour && time - end < 30 * 24 * hour) {
      add("report_missing", encounter.id, {
        title: `Rapport manquant : ${name}`,
        detail: [when, helper].filter(Boolean).join(" · "),
        href: newReportPath({ intervention: encounter.id }),
        since: encounter.starts_at,
        clientId: encounter.client_id,
      });
    }
  }

  const planned = new Set(
    core.encounters.filter((e) => e.status === "scheduled" && new Date(e.starts_at).getTime() > time).map((e) => e.client_id),
  );
  for (const client of core.clients) {
    if (client.plan_status !== "active" || client.plan === "none") continue;
    const regular = client.plan === "subscription";
    const since = client.created_at;
    if (regular && !planned.has(client.id)) {
      add("client_no_next", client.id, {
        title: `Aucune intervention planifiée : ${client.full_name}`,
        detail: "Client régulier, rien au planning des 3 prochains mois",
        href: `${clientPath(client.id)}?onglet=interventions`,
        since,
        clientId: client.id,
      });
    }
    if (regular && !client.companion_id) {
      add("client_no_companion", client.id, {
        title: `Sans intervenant attitré : ${client.full_name}`,
        detail: "Choisissez la personne référente dans sa fiche",
        href: clientPath(client.id),
        since,
        clientId: client.id,
      });
    }
    if (!client.emergency_contact_phone) {
      add("client_no_emergency", client.id, {
        title: `Personne à prévenir manquante : ${client.full_name}`,
        detail: "Ajoutez un nom et un téléphone dans sa fiche",
        href: clientPath(client.id),
        since,
        clientId: client.id,
      });
    }
  }

  return out.sort((a, b) => rank[a.sev] - rank[b.sev] || b.since.localeCompare(a.since));
}

export const openAlerts = (alerts: Alert[]) => alerts.filter((a) => !a.dismissed);

/** How far a calendar day is, for a task: "en retard de 2 j", "aujourd'hui", "dans 3 j". */
export function dueLabel(due: string | null, today = todayIso()) {
  if (!due) return "Sans date";
  const n = daysFromToday(due, today);
  return n < 0 ? `en retard de ${-n} j` : formatRelativeDay(due, today);
}

export { dayOf };
