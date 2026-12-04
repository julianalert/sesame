import type { Metadata } from "next";
import { Topbar } from "@/components/crm/chrome";
import { NewClientButton } from "@/components/crm/forms";
import { DataTable, type Row } from "@/components/crm/table";
import { Empty, KIND_COLOR, PageHeadFor, plural } from "@/components/crm/ui";
import { dayOf, formatRelativeDay, formatShortDateTime, todayIso } from "@/i18n/format";
import { offerOf, plan, planStatus } from "@/lib/crm/labels";
import { clientPath, crm } from "@/lib/crm/paths";
import { requireCrm } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { clientChoices } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  const user = await requireCrm();
  const store = await getStore();
  const today = todayIso();

  if (!user.isStaff) {
    // A helper sees the people they visit, with what the visit needs.
    const clients = (await store.agenda())?.clients ?? [];
    const rows: Row[] = clients.map((c) => ({
      id: c.id,
      href: clientPath(c.id),
      cells: {
        name: { text: c.full_name, avatar: KIND_COLOR.client, sub: c.regular ? "Vous êtes son intervenant attitré" : undefined },
        address: { text: c.address ?? "" },
        phone: { text: c.phone ?? "" },
        next: { text: c.next_at ? formatShortDateTime(c.next_at) : "", sort: c.next_at ?? "9999" },
        report: { text: c.last_report_on ? formatRelativeDay(c.last_report_on, today) : "", sort: c.last_report_on ?? "" },
      },
    }));
    return (
      <>
        <Topbar title="Mes clients" />
        <div className="content">
          <div className="wrap">
            <PageHeadFor href={crm.clients} desc={`${plural(clients.length, "personne", "personnes")} chez qui vous intervenez`} />
            <DataTable
              columns={[
                { key: "name", label: "Nom", icon: "title" },
                { key: "address", label: "Adresse", icon: "pin" },
                { key: "phone", label: "Téléphone", icon: "phone" },
                { key: "next", label: "Prochaine intervention", icon: "calendar" },
                { key: "report", label: "Dernier rapport", icon: "doc" },
              ]}
              rows={rows}
              searchLabel="Rechercher un client…"
              noun={["client", "clients"]}
              empty={<Empty title="Aucun client pour l'instant">Vos clients apparaissent ici dès qu&apos;une intervention vous est attribuée.</Empty>}
            />
          </div>
        </div>
      </>
    );
  }

  const core = await store.core();
  const now = new Date().toISOString();
  const helpers = new Map(core.companions.map((k) => [k.id, k.full_name]));
  const next = new Map<string, string>();
  for (const e of [...core.encounters].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    if (e.status === "scheduled" && e.starts_at > now && !next.has(e.client_id)) next.set(e.client_id, e.starts_at);
  }
  const lastReport = new Map<string, string>();
  for (const r of core.reports) {
    if (r.status === "published" && (lastReport.get(r.client_id) ?? "") < r.visit_date) lastReport.set(r.client_id, r.visit_date);
  }
  const rows: Row[] = [...core.clients]
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"))
    .map((c) => {
      const offer = offerOf(c.offer);
      return {
        id: c.id,
        href: clientPath(c.id),
        cells: {
          name: { text: c.full_name, avatar: KIND_COLOR.client },
          status: { text: planStatus[c.plan_status].label, pill: { color: planStatus[c.plan_status].color, status: true } },
          offer: { text: offer?.label ?? "", pill: { color: offer?.color } },
          plan: { text: plan[c.plan].label, pill: { color: plan[c.plan].color } },
          helper: { text: (c.companion_id && helpers.get(c.companion_id)) || "" },
          next: { text: next.has(c.id) ? formatShortDateTime(next.get(c.id)!) : "", sort: next.get(c.id) ?? "9999" },
          report: { text: lastReport.has(c.id) ? formatRelativeDay(lastReport.get(c.id)!, today) : "", sort: lastReport.get(c.id) ?? "" },
          phone: { text: c.phone ?? "" },
          since: { text: formatRelativeDay(dayOf(c.created_at), today), sort: c.created_at },
        },
      };
    });
  const active = core.clients.filter((c) => c.plan_status === "active");

  return (
    <>
      <Topbar title="Clients" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.clients} desc={`${plural(core.clients.length, "fiche", "fiches")} · ${plural(active.length, "actif", "actifs")}`} />
          <DataTable
            columns={[
              { key: "name", label: "Nom", icon: "title" },
              { key: "status", label: "Statut", icon: "select" },
              { key: "offer", label: "Offre", icon: "select" },
              { key: "plan", label: "Formule", icon: "repeat" },
              { key: "helper", label: "Intervenant", icon: "team" },
              { key: "next", label: "Prochaine intervention", icon: "calendar" },
              { key: "report", label: "Dernier rapport", icon: "doc" },
              { key: "phone", label: "Téléphone", icon: "phone" },
              { key: "since", label: "Client depuis", icon: "clock" },
            ]}
            rows={rows}
            filters={[
              { key: "status", label: "Statut" },
              { key: "offer", label: "Offre" },
              { key: "plan", label: "Formule" },
              { key: "helper", label: "Intervenant", icon: "team" },
            ]}
            searchLabel="Rechercher un client…"
            noun={["client", "clients"]}
            actions={<NewClientButton choices={clientChoices(core)} />}
            empty={<Empty title="Aucun client">Créez une fiche, ou transformez une demande en client depuis la page Demandes.</Empty>}
          />
        </div>
      </div>
    </>
  );
}
