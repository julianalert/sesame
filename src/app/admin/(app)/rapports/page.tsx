import type { Metadata } from "next";
import Link from "next/link";
import { Topbar } from "@/components/crm/chrome";
import { ReportCard } from "@/components/crm/report-card";
import { ReportActions } from "@/components/crm/reports";
import { Board, Empty, Icon, PageHeadFor, Pager, plural } from "@/components/crm/ui";
import { formatShortDateTime } from "@/i18n/format";
import { crm, newReportPath } from "@/lib/crm/paths";
import { requireCrm } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions, reportView } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Rapports" };

const PER_PAGE = 10;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireCrm();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const flagged = sp.vue === "signales";
  const helper = user.isStaff && typeof sp.intervenant === "string" ? sp.intervenant : "";

  const store = await getStore();
  const [reports, open, helpers, agenda] = await Promise.all([
    store.reports({ flagged, companionId: helper || undefined, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    user.isStaff ? store.reports({ flagged: true, limit: 1 }) : null,
    user.isStaff ? store.core().then(helperOptions) : null,
    user.isStaff ? null : store.agenda(),
  ]);
  const toReport = agenda?.to_report ?? [];

  const href = (next: { vue?: string; intervenant?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (next.vue ?? (flagged ? "signales" : "")) query.set("vue", next.vue ?? "signales");
    const h = next.intervenant ?? helper;
    if (h) query.set("intervenant", h);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const text = query.toString();
    return text ? `${crm.reports}?${text}` : crm.reports;
  };

  return (
    <>
      <Topbar title={user.isStaff ? "Rapports" : "Mes rapports"} />
      <div className="content">
        <div className="wrap">
          <PageHeadFor
            href={crm.reports}
            desc={
              user.isStaff
                ? `${plural(reports.total, "rapport", "rapports")}${flagged ? " avec un point d'attention à traiter" : ""} · écrits par les intervenants après chaque intervention`
                : "Un rapport après chaque intervention : votre client le lit dans son espace."
            }
          >
            <Link className="btn primary" href={newReportPath()}>
              <Icon name="plus" /> Nouveau rapport
            </Link>
          </PageHeadFor>

          {toReport.length ? (
            <div className="boards">
              <Board color="var(--serious)" title="Rapports à écrire" count={toReport.length}>
                {toReport.map((v) => (
                  <div className="trow" key={v.id}>
                    <span className="lead">
                      <Icon name="edit" />
                    </span>
                    <div className="tt">
                      <span className="t">{v.client.full_name}</span>
                      <div className="m">
                        <span>{formatShortDateTime(v.starts_at)}</span>
                        {v.activity ? <span>{v.activity}</span> : null}
                      </div>
                    </div>
                    <Link className="btn sm primary" href={newReportPath({ intervention: v.id })}>
                      Écrire
                    </Link>
                  </div>
                ))}
              </Board>
            </div>
          ) : null}

          {user.isStaff ? (
            <>
              <div className="viewbar">
                <div className="vtabs" role="group" aria-label="Vue">
                  <Link className={"vtab" + (flagged ? "" : " on")} href={href({ vue: "" })}>
                    Tous
                  </Link>
                  <Link className={"vtab" + (flagged ? " on" : "")} href={href({ vue: "signales" })}>
                    <Icon name="flag" /> Points d&apos;attention <span className="n">{open?.total ?? 0}</span>
                  </Link>
                </div>
              </div>
              <div className="filters">
                <Link className={"fpill" + (helper ? "" : " on")} href={href({ intervenant: "" })}>
                  Toute l&apos;équipe
                </Link>
                {helpers?.map((h) => (
                  <Link key={h.value} className={"fpill" + (helper === h.value ? " on" : "")} href={href({ intervenant: h.value })}>
                    {h.label}
                  </Link>
                ))}
              </div>
            </>
          ) : null}

          {reports.items.length ? (
            <ul className="tl" style={{ marginTop: 18, maxWidth: 860 }}>
              {reports.items.map((r) => (
                <ReportCard key={r.id} report={reportView(r)} showClient>
                  <ReportActions id={r.id} canEdit={r.can_edit} canDelete={user.isStaff} canHandle={user.isStaff && r.needs_attention && !r.attention_handled_at} />
                </ReportCard>
              ))}
            </ul>
          ) : flagged ? (
            <Empty title="Aucun point d'attention à traiter">Quand un intervenant signale quelque chose dans son rapport, il apparaît ici.</Empty>
          ) : (
            <Empty title="Aucun rapport pour l'instant">
              {user.isStaff ? "Les intervenants écrivent un rapport après chaque intervention, depuis leur téléphone." : "Écrivez votre premier rapport après votre prochaine intervention."}
            </Empty>
          )}
          <Pager page={page} total={reports.total} perPage={PER_PAGE} href={(n) => href({ page: n })} label="Pages des rapports" />
        </div>
      </div>
    </>
  );
}
