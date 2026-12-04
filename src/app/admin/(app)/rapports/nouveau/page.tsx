import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Topbar } from "@/components/crm/chrome";
import { ReportForm, type ReportDraft } from "@/components/crm/reports";
import { PageHead } from "@/components/crm/ui";
import { dayOf, formatDuration, formatLongDay, formatTime, todayIso } from "@/i18n/format";
import { moodOptions, serviceOptions } from "@/lib/crm/labels";
import { clientPath, crm } from "@/lib/crm/paths";
import { requireCrm } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Nouveau rapport" };

/**
 * A new report, from a visit (`?intervention=`), for a client (`?client=`) or
 * from scratch. The database checks again that this helper may write it.
 */
export default async function NewReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireCrm();
  const sp = await searchParams;
  const visitId = typeof sp.intervention === "string" ? sp.intervention : "";
  const clientId = typeof sp.client === "string" ? sp.client : "";
  const store = await getStore();

  const draft: ReportDraft = {
    id: null,
    clientId: null,
    encounterId: null,
    companionId: user.companionId,
    visitDate: todayIso(),
    durationMinutes: null,
    services: [],
    mood: null,
    summary: "",
    internalNote: "",
    needsAttention: false,
    published: false,
  };
  let context: { name: string; detail: string } | null = null;
  let clients: Array<{ id: string; name: string }> = [];
  let helpers = null;
  let backTo: string = crm.reports;

  const describe = (visit: { starts_at: string; duration_minutes: number; activity: string | null }) =>
    `${formatLongDay(dayOf(visit.starts_at))} à ${formatTime(visit.starts_at)} · ${formatDuration(visit.duration_minutes)}${visit.activity ? ` · ${visit.activity}` : ""}`;

  if (user.isStaff) {
    const core = await store.core();
    helpers = helperOptions(core);
    clients = core.clients.map((c) => ({ id: c.id, name: c.full_name }));
    if (visitId) {
      // Older visits are not in the working set: look in the client's own history.
      const visit = core.encounters.find((e) => e.id === visitId) ?? (clientId ? (await store.clientEncounters(clientId)).find((e) => e.id === visitId) : undefined);
      if (!visit) notFound();
      const client = core.clients.find((c) => c.id === visit.client_id);
      Object.assign(draft, {
        encounterId: visit.id,
        clientId: visit.client_id,
        companionId: visit.companion_id,
        visitDate: dayOf(visit.starts_at),
        durationMinutes: visit.actual_minutes ?? visit.duration_minutes,
      });
      context = { name: client?.full_name ?? "Client", detail: describe(visit) };
      backTo = clientPath(visit.client_id);
    } else if (clientId) {
      const client = core.clients.find((c) => c.id === clientId);
      if (!client) notFound();
      Object.assign(draft, { clientId, companionId: client.companion_id, durationMinutes: client.encounter_minutes });
      context = { name: client.full_name, detail: "Rapport hors intervention planifiée" };
      backTo = clientPath(clientId);
    }
  } else {
    const agenda = await store.agenda();
    clients = (agenda?.clients ?? []).map((c) => ({ id: c.id, name: c.full_name }));
    backTo = crm.home;
    if (visitId) {
      const visit = [...(agenda?.to_report ?? []), ...(agenda?.upcoming ?? [])].find((v) => v.id === visitId);
      if (!visit) notFound();
      Object.assign(draft, { encounterId: visit.id, clientId: visit.client.id, visitDate: dayOf(visit.starts_at), durationMinutes: visit.duration_minutes });
      context = { name: visit.client.full_name, detail: describe(visit) };
    } else if (clientId) {
      const client = clients.find((c) => c.id === clientId);
      if (!client) notFound();
      draft.clientId = clientId;
      context = { name: client.name, detail: "Rapport hors intervention planifiée" };
      backTo = clientPath(clientId);
    }
  }

  return (
    <>
      <Topbar title="Nouveau rapport" crumbs={[{ href: crm.reports, label: user.isStaff ? undefined : "Mes rapports" }]} />
      <div className="content">
        <div className="wrap">
          <PageHead icon="edit" color="var(--c7)" title="Nouveau rapport" desc="Quelques lignes après l'intervention. Le client les lit dans son espace." />
          <ReportForm draft={draft} context={context} clients={clients} helpers={helpers} services={serviceOptions} moods={moodOptions} backTo={backTo} />
        </div>
      </div>
    </>
  );
}
