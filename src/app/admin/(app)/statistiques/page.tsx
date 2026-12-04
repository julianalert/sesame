import type { Metadata } from "next";
import Link from "next/link";
import { Topbar } from "@/components/crm/chrome";
import { Columns, HBars, Icon, Kpi, PageHeadFor, cssVars, plural } from "@/components/crm/ui";
import { addDays, dayOf, formatDay, formatDuration, formatShare, localToIso, todayIso } from "@/i18n/format";
import { leadStatus, offerOptions, planStatus } from "@/lib/crm/labels";
import { crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { weekStart } from "@/lib/crm/views";
import { leadStatuses, planStatuses } from "@/lib/types";

export const metadata: Metadata = { title: "Statistiques" };

const RANGES = [4, 12, 26] as const;

function Card({ icon, color, title, children }: { icon: string; color: string; title: string; children: React.ReactNode }) {
  return (
    <section className="card pad" style={cssVars({ "--pc": color })}>
      <h2 className="h2">
        <Icon name={icon} /> {title}
      </h2>
      {children}
    </section>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCrmStaff();
  const { semaines } = await searchParams;
  const weeks = RANGES.find((r) => String(r) === semaines) ?? 12;
  const store = await getStore();
  const today = todayIso();
  // Whole weeks, Monday to Sunday, ending with the current one.
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const [core, stats] = await Promise.all([store.core(), store.stats(localToIso(`${first}T00:00`)!)]);

  const minutes = (e: (typeof stats.encounters)[number]) => e.actual_minutes ?? e.duration_minutes;
  const done = stats.encounters.filter((e) => e.status === "completed");
  const cancelledClient = stats.encounters.filter((e) => e.status === "cancelled_client").length;
  const cancelledTeam = stats.encounters.filter((e) => e.status === "cancelled_team").length;
  const closed = done.length + cancelledClient + cancelledTeam;
  const reported = new Set(stats.reports.map((r) => r.encounter_id));
  const withReport = done.filter((e) => reported.has(e.id)).length;
  const totalMinutes = done.reduce((sum, e) => sum + minutes(e), 0);

  const perWeek = Array.from({ length: weeks }, (_, i) => {
    const start = addDays(first, 7 * i);
    const list = done.filter((e) => dayOf(e.starts_at) >= start && dayOf(e.starts_at) < addDays(start, 7));
    return { start, hours: Math.round(list.reduce((sum, e) => sum + minutes(e), 0) / 6) / 10, count: list.length };
  });

  const helperName = new Map(core.companions.map((k) => [k.id, k.full_name]));
  const clientName = new Map(core.clients.map((c) => [c.id, c.full_name]));
  const group = (key: (e: (typeof done)[number]) => string) => {
    const totals = new Map<string, number>();
    for (const e of done) totals.set(key(e), (totals.get(key(e)) ?? 0) + minutes(e));
    return [...totals].sort((a, b) => b[1] - a[1]);
  };
  const byHelper = group((e) => (e.companion_id && helperName.get(e.companion_id)) || "Sans intervenant");
  const byClient = group((e) => clientName.get(e.client_id) ?? "Client").slice(0, 8);
  const hours = (m: number) => Math.round(m / 6) / 10;

  const activeClients = core.clients.filter((c) => c.plan_status === "active");

  return (
    <>
      <Topbar title="Statistiques" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.stats} desc={`Activité des ${weeks} dernières semaines, du ${formatDay(first)} à aujourd'hui`}>
            <div className="vtabs" role="group" aria-label="Période">
              {RANGES.map((r) => (
                <Link key={r} className={"vtab" + (r === weeks ? " on" : "")} href={r === 12 ? crm.stats : `${crm.stats}?semaines=${r}`}>
                  {r} semaines
                </Link>
              ))}
            </div>
          </PageHeadFor>

          <div className="kpis">
            <Kpi icon="clock" color="var(--c4)" label="Heures réalisées" value={totalMinutes ? formatDuration(totalMinutes) : "0 h"} detail={`${formatDuration(Math.round(totalMinutes / weeks / 5) * 5)} par semaine en moyenne`} />
            <Kpi icon="calendar" color="var(--c3)" label="Interventions réalisées" value={done.length} detail={done.length ? `${formatDuration(Math.round(totalMinutes / done.length / 5) * 5)} en moyenne` : "Aucune sur la période"} />
            <Kpi icon="x" color="var(--c8)" label="Annulations" value={closed ? formatShare(cancelledClient + cancelledTeam, closed) : "–"} detail={`${cancelledClient} par le client · ${cancelledTeam} par l'équipe`} />
            <Kpi icon="doc" color="var(--c7)" label="Interventions avec rapport" value={done.length ? formatShare(withReport, done.length) : "–"} detail={`${withReport} sur ${done.length}`} href={crm.reports} />
          </div>

          <div className="stack">
            <Card icon="chart" color="var(--c4)" title="Heures réalisées par semaine">
              <Columns points={perWeek.map((w) => ({ label: `Semaine du ${formatDay(w.start)}`, value: w.hours }))} color="var(--c4)" from={`Sem. du ${formatDay(perWeek[0].start)}`} to="Cette semaine" />
              <details className="rules">
                <summary>Voir les chiffres</summary>
                <div className="ftbl-wrap">
                  <table className="ftbl">
                    <thead>
                      <tr>
                        <th scope="col">Semaine du</th>
                        <th scope="col" className="num">Interventions</th>
                        <th scope="col" className="num">Heures</th>
                      </tr>
                    </thead>
                    <tbody>
                      {perWeek.toReversed().map((w) => (
                        <tr key={w.start}>
                          <th scope="row">{formatDay(w.start)}</th>
                          <td className="num">{w.count}</td>
                          <td className="num">{String(w.hours).replace(".", ",")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </Card>

            <div className="grid2">
              <Card icon="team" color="var(--c6)" title="Heures par intervenant">
                {byHelper.length ? <HBars color="var(--c6)" rows={byHelper.map(([l, m]) => ({ l, v: hours(m), display: formatDuration(m) }))} /> : <p className="empty-t">Aucune intervention réalisée sur la période.</p>}
              </Card>
              <Card icon="user" color="var(--c1)" title="Heures par client (les 8 premiers)">
                {byClient.length ? <HBars color="var(--c1)" rows={byClient.map(([l, m]) => ({ l, v: hours(m), display: formatDuration(m) }))} /> : <p className="empty-t">Aucune intervention réalisée sur la période.</p>}
              </Card>
              <Card icon="select" color="var(--c5)" title={`Clients actifs par offre (${activeClients.length})`}>
                <HBars color="var(--c5)" rows={[...offerOptions.map((o) => ({ l: o.label, v: activeClients.filter((c) => c.offer === o.value).length })), { l: "Offre à définir", v: activeClients.filter((c) => !c.offer).length }].filter((r) => r.v)} />
                <p className="fig-note">
                  {planStatuses.map((s) => `${planStatus[s].label.toLocaleLowerCase("fr")} : ${core.clients.filter((c) => c.plan_status === s).length}`).join(" · ")}
                </p>
              </Card>
              <Card icon="inbox" color="var(--c2)" title={`Demandes par statut (${core.leads.length})`}>
                <HBars color="var(--c2)" rows={leadStatuses.map((s) => ({ l: leadStatus[s].label, v: core.leads.filter((l) => l.status === s).length, href: crm.leads })).filter((r) => r.v)} />
                <p className="fig-note">
                  {plural(core.leads.filter((l) => l.client_id).length, "demande devenue", "demandes devenues")} fiche client. Le détail du parcours sur le site est dans{" "}
                  <Link href={crm.audience} style={{ textDecoration: "underline" }}>
                    Audience
                  </Link>
                  .
                </p>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
