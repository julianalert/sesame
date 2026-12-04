import type { Metadata } from "next";
import Link from "next/link";
import { Topbar } from "@/components/crm/chrome";
import { LeadBoard, type LeadCard } from "@/components/crm/leads";
import { DataTable, type Row } from "@/components/crm/table";
import { Empty, Icon, KIND_COLOR, PageHeadFor, plural } from "@/components/crm/ui";
import { dayOf, formatRelativeDay, nowMs, todayIso } from "@/i18n/format";
import { fit, leadStatus, leadStatusOptions, offerOf } from "@/lib/crm/labels";
import { crm, leadPath } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { zoneLabel } from "@/lib/labels";

export const metadata: Metadata = { title: "Demandes" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCrmStaff();
  const table = (await searchParams).vue === "tableau";
  const core = await (await getStore()).core();
  const today = todayIso();
  const now = nowMs();
  const leads = [...core.leads].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const waiting = leads.filter((l) => l.status === "new");

  const cards: LeadCard[] = leads.map((l) => ({
    id: l.id,
    name: l.full_name,
    status: l.status,
    age: formatRelativeDay(dayOf(l.created_at), today),
    offer: offerOf(l.offer)?.label ?? "Offre à définir",
    zone: zoneLabel(l.zone),
    phone: l.phone,
    late: l.status === "new" && now - new Date(l.created_at).getTime() > 24 * 3_600_000,
  }));
  const rows: Row[] = leads.map((l) => {
    const offer = offerOf(l.offer);
    return {
      id: l.id,
      href: leadPath(l.id),
      cells: {
        name: { text: l.full_name, avatar: KIND_COLOR.lead, sub: l.beneficiary_name ? `Pour ${l.beneficiary_name}` : undefined },
        status: { text: leadStatus[l.status].label, pill: { color: leadStatus[l.status].color, status: true } },
        offer: { text: offer?.label ?? "", pill: { color: offer?.color } },
        zone: { text: zoneLabel(l.zone) },
        fit: { text: fit[l.fit].label, pill: { color: fit[l.fit].color } },
        phone: { text: l.phone },
        received: { text: formatRelativeDay(dayOf(l.created_at), today), sort: l.created_at },
        source: { text: l.source ?? "" },
      },
    };
  });

  return (
    <>
      <Topbar title="Demandes" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.leads} desc={`${plural(leads.length, "demande reçue", "demandes reçues")} par le formulaire du site · ${plural(waiting.length, "à traiter", "à traiter")}`} />
          {table ? (
            <>
              <div style={{ marginTop: 14 }}>
                <Link className="btn ghost sm" href={crm.leads}>
                  <Icon name="board" /> Voir en colonnes
                </Link>
              </div>
              <DataTable
                columns={[
                  { key: "name", label: "Nom", icon: "title" },
                  { key: "status", label: "Statut", icon: "select" },
                  { key: "offer", label: "Offre", icon: "select" },
                  { key: "zone", label: "Ville", icon: "pin" },
                  { key: "fit", label: "Profil", icon: "select" },
                  { key: "phone", label: "Téléphone", icon: "phone" },
                  { key: "received", label: "Reçue", icon: "clock" },
                  { key: "source", label: "Origine", icon: "globe" },
                ]}
                rows={rows}
                filters={[
                  { key: "status", label: "Statut" },
                  { key: "offer", label: "Offre" },
                  { key: "zone", label: "Ville", icon: "pin" },
                ]}
                searchLabel="Rechercher une demande…"
                noun={["demande", "demandes"]}
                empty={<Empty title="Aucune demande">Les demandes envoyées depuis le formulaire du site arrivent ici.</Empty>}
              />
            </>
          ) : (
            <>
              <div className="viewbar">
                <div className="vtabs" role="group" aria-label="Affichage">
                  <span className="vtab on">
                    <Icon name="board" /> Colonnes
                  </span>
                  <Link className="vtab" href={`${crm.leads}?vue=tableau`}>
                    <Icon name="table" /> Tableau
                  </Link>
                </div>
              </div>
              {leads.length ? <LeadBoard leads={cards} statuses={leadStatusOptions} /> : <Empty title="Aucune demande">Les demandes envoyées depuis le formulaire du site arrivent ici.</Empty>}
            </>
          )}
        </div>
      </div>
    </>
  );
}
