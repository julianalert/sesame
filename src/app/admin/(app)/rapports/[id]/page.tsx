import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Topbar } from "@/components/crm/chrome";
import { ReportCard } from "@/components/crm/report-card";
import { ReportActions, ReportForm } from "@/components/crm/reports";
import { Icon, PageHead } from "@/components/crm/ui";
import { formatLongDay, formatShortDateTime } from "@/i18n/format";
import { moodOptions, serviceOptions } from "@/lib/crm/labels";
import { clientPath, crm, reportPath } from "@/lib/crm/paths";
import { requireCrm } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions, reportView } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Rapport" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReportPage({ params, searchParams }: Props) {
  const user = await requireCrm();
  const { id } = await params;
  const editing = (await searchParams).modifier === "1";
  const store = await getStore();
  const report = (await store.reports({ id, limit: 1 })).items[0];
  if (!report) notFound();
  const view = reportView(report);
  const crumbs = [{ href: crm.reports, label: user.isStaff ? undefined : "Mes rapports" }];

  if (editing && report.can_edit) {
    const helpers = user.isStaff ? helperOptions(await store.core()) : null;
    return (
      <>
        <Topbar title="Modifier le rapport" crumbs={crumbs} />
        <div className="content">
          <div className="wrap">
            <PageHead icon="edit" color="var(--c7)" title="Modifier le rapport" desc={report.status === "published" ? "Ce rapport est publié : le client verra la nouvelle version." : "Brouillon : le client ne le voit pas encore."} />
            <ReportForm
              draft={{
                id: report.id,
                clientId: report.client_id,
                encounterId: report.encounter_id,
                companionId: report.companion_id,
                visitDate: report.visit_date,
                durationMinutes: report.duration_minutes,
                services: report.services,
                mood: report.mood,
                summary: report.summary,
                internalNote: report.internal_note ?? "",
                needsAttention: report.needs_attention,
                published: report.status === "published",
              }}
              context={{ name: report.client_name, detail: `${formatLongDay(report.visit_date)}${report.companion_name ? ` · ${report.companion_name}` : ""}` }}
              clients={[]}
              helpers={helpers}
              services={serviceOptions}
              moods={moodOptions}
              backTo={reportPath(report.id)}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title={`Rapport du ${formatLongDay(report.visit_date).toLocaleLowerCase("fr")}`} crumbs={crumbs} />
      <div className="content">
        <div className="wrap">
          <PageHead
            icon="doc"
            color="var(--c7)"
            title={report.client_name}
            desc={
              report.status === "published"
                ? `Publié le ${formatShortDateTime(report.published_at ?? report.created_at)} · visible par le client`
                : "Brouillon · le client ne le voit pas encore"
            }
          >
            <Link className="btn" href={clientPath(report.client_id)}>
              <Icon name="user" /> Fiche client
            </Link>
          </PageHead>
          <ul className="tl" style={{ marginTop: 26, maxWidth: 860 }}>
            <ReportCard report={view}>
              <ReportActions
                id={report.id}
                canEdit={report.can_edit}
                canDelete={user.isStaff}
                canHandle={user.isStaff && report.needs_attention && !report.attention_handled_at}
                afterDelete={crm.reports}
              />
            </ReportCard>
          </ul>
          {report.needs_attention && report.attention_handled_at ? <p className="fig-note">Point d&apos;attention traité le {formatShortDateTime(report.attention_handled_at)}.</p> : null}
        </div>
      </div>
    </>
  );
}
