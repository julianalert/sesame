import type { Metadata } from "next";
import Link from "next/link";
import { HomeAlerts } from "@/components/crm/alerts";
import { Topbar } from "@/components/crm/chrome";
import { VisitCard } from "@/components/crm/helper";
import { CloseRequestButton } from "@/components/crm/leads";
import { TaskRow } from "@/components/crm/tasks";
import { Board, Chip, Icon, KIND_COLOR, Kpi, Pill, cssVars, plural } from "@/components/crm/ui";
import { addDays, currentHour, dayOf, formatDuration, formatLongDay, formatRelativeDay, formatShortDateTime, formatTime, monthStartIso, nowMs, todayIso } from "@/i18n/format";
import { computeAlerts, openAlerts } from "@/lib/crm/alerts";
import { encounterStatus, leadStatus, offerOf, requestKind } from "@/lib/crm/labels";
import { clientPath, crm, leadPath, newReportPath, reportPath } from "@/lib/crm/paths";
import { requireCrm, type CrmUser } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { alertView, taskLinks, weekStart } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Accueil" };

function Stat({ href, icon, color, n, label }: { href: string; icon: string; color: string; n: number; label: string }) {
  return (
    <Link className="stat" href={href} style={cssVars({ "--pc": color })}>
      <Icon name={icon} />
      <b>{n}</b> {label}
    </Link>
  );
}

function hello(name: string) {
  const first = name.split(/[\s@]/)[0];
  return `${currentHour() < 18 ? "Bonjour" : "Bonsoir"}${first ? `, ${first}` : ""}`;
}

export default async function HomePage() {
  const user = await requireCrm();
  return user.isStaff ? <StaffHome user={user} /> : <HelperHome user={user} />;
}

/** The office's morning page: what happens today, what is late, what waits for an answer. */
async function StaffHome({ user }: { user: CrmUser }) {
  const store = await getStore();
  const core = await store.core();
  const now = new Date();
  const today = todayIso(now);
  const clients = new Map(core.clients.map((c) => [c.id, c]));
  const helpers = new Map(core.companions.map((k) => [k.id, k.full_name]));
  const links = taskLinks(core);

  const todays = core.encounters.filter((e) => dayOf(e.starts_at) === today).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const openTasks = core.tasks.filter((t) => !t.done);
  const lateTasks = openTasks.filter((t) => t.due && t.due < today);
  const dueTasks = [...lateTasks, ...openTasks.filter((t) => t.due === today)].sort((a, b) => (a.due ?? "").localeCompare(b.due ?? ""));
  const newLeads = core.leads.filter((l) => l.status === "new").sort((a, b) => b.created_at.localeCompare(a.created_at));
  const requests = core.requests.filter((r) => r.status === "open").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const alerts = openAlerts(computeAlerts(core, now));
  const latest = (await store.reports({ limit: 5 })).items;

  // The week (Monday to Sunday) and the month so far.
  const monday = weekStart(today);
  const live = core.encounters.filter((e) => e.status === "scheduled" || e.status === "completed");
  const week = live.filter((e) => dayOf(e.starts_at) >= monday && dayOf(e.starts_at) < addDays(monday, 7));
  const month = core.encounters.filter((e) => e.status === "completed" && e.starts_at >= monthStartIso(now));
  const monthMinutes = month.reduce((sum, e) => sum + (e.actual_minutes ?? e.duration_minutes), 0);
  const active = core.clients.filter((c) => c.plan_status === "active" && c.plan !== "none");
  const reported = new Set(core.reports.map((r) => r.encounter_id));
  const done30 = core.encounters.filter((e) => e.status === "completed" && e.starts_at >= addDays(today, -30));
  const done30Reported = done30.filter((e) => reported.has(e.id)).length;

  return (
    <>
      <Topbar title="Accueil" />
      <div className="content home">
        <div className="wrap">
          <header className="hello">
            <p className="date-line">{formatLongDay(today)}</p>
            <h1>{hello(user.name)}</h1>
            <nav className="hello-stats" aria-label="Synthèse">
              <Stat href={crm.planning} icon="calendar" color="var(--c3)" n={todays.filter((e) => e.status !== "cancelled_client" && e.status !== "cancelled_team").length} label={todays.length === 1 ? "intervention aujourd'hui" : "interventions aujourd'hui"} />
              <Stat href={crm.tasks} icon={lateTasks.length ? "alert" : "check"} color={lateTasks.length ? "var(--crit)" : "var(--good)"} n={lateTasks.length} label={lateTasks.length === 1 ? "tâche en retard" : "tâches en retard"} />
              <Stat href={crm.alerts} icon="bell" color="var(--c2)" n={alerts.length} label={alerts.length === 1 ? "alerte" : "alertes"} />
              <Stat href={crm.leads} icon="inbox" color="var(--c1)" n={newLeads.length} label={newLeads.length === 1 ? "nouvelle demande" : "nouvelles demandes"} />
            </nav>
          </header>

          <div className="sec-label">
            <Icon name="calendar" /> Aujourd&apos;hui
            <Link className="more" href={crm.planning}>
              Tout le planning →
            </Link>
          </div>
          <div className="plan-grid">
            <Board color="var(--c3)" title="Interventions du jour" count={todays.length}>
              {todays.length ? (
                todays.map((e) => {
                  const status = encounterStatus[e.status];
                  const client = clients.get(e.client_id);
                  return (
                    <div className="trow" key={e.id}>
                      <span className="lead">
                        <Icon name="clock" />
                      </span>
                      <div className="tt">
                        <span className="t">
                          <b style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{formatTime(e.starts_at)}</b> · {formatDuration(e.duration_minutes)}
                          {e.activity ? ` · ${e.activity}` : ""}
                        </span>
                        <div className="m">
                          {client ? <Chip href={clientPath(client.id)} name={client.full_name} color={KIND_COLOR.client} /> : null}
                          {e.companion_id ? <span>{helpers.get(e.companion_id)}</span> : <span className="late">Sans intervenant</span>}
                          {e.status !== "scheduled" ? <Pill color={status.color}>{status.label}</Pill> : null}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="empty-t">Aucune intervention prévue aujourd&apos;hui.</p>
              )}
            </Board>
            <Board color={lateTasks.length ? "var(--crit)" : "var(--c1)"} title="Tâches à faire" count={dueTasks.length} more={<Link className="more" href={crm.tasks}>Toutes →</Link>}>
              {dueTasks.length ? dueTasks.slice(0, 8).map((t) => <TaskRow key={t.id} task={t} link={links[t.id]} />) : <p className="empty-t">Rien à faire aujourd&apos;hui, rien en retard.</p>}
            </Board>
            <Board color="var(--c2)" title="En attente de réponse" count={newLeads.length + requests.length}>
              {newLeads.slice(0, 5).map((lead) => (
                <div className="trow" key={lead.id}>
                  <span className="lead">
                    <Icon name="inbox" />
                  </span>
                  <div className="tt">
                    <Link className="t" href={leadPath(lead.id)}>
                      {lead.full_name}
                    </Link>
                    <div className="m">
                      <Pill color={leadStatus.new.color} status>
                        Nouvelle demande
                      </Pill>
                      <span>{offerOf(lead.offer)?.label ?? "Offre à définir"}</span>
                      <span>{formatRelativeDay(dayOf(lead.created_at), today)}</span>
                    </div>
                  </div>
                </div>
              ))}
              {requests.slice(0, 5).map((request) => {
                const client = clients.get(request.client_id);
                return (
                  <div className="trow" key={request.id}>
                    <span className="lead">
                      <Icon name="note" />
                    </span>
                    <div className="tt">
                      <Link className="t" href={`${clientPath(request.client_id)}?onglet=suivi`}>
                        {requestKind[request.kind]}
                      </Link>
                      <div className="m">
                        {client ? <Chip href={clientPath(client.id)} name={client.full_name} color={KIND_COLOR.client} /> : null}
                        {request.preferred_time ? <span>{request.preferred_time}</span> : null}
                        <span>{formatRelativeDay(dayOf(request.created_at), today)}</span>
                      </div>
                    </div>
                    <CloseRequestButton id={request.id} />
                  </div>
                );
              })}
              {newLeads.length + requests.length ? null : <p className="empty-t">Personne n&apos;attend de réponse.</p>}
            </Board>
          </div>

          <div className="sec-label">
            <Icon name="chart" /> Suivi
          </div>
          <div className="home-grid2">
            <Board color="var(--c7)" title="Derniers rapports" count={latest.length} more={<Link className="more" href={crm.reports}>Tous →</Link>}>
              {latest.length ? (
                latest.map((r) => (
                  <div className="trow" key={r.id}>
                    <span className="lead">
                      <Icon name={r.needs_attention && !r.attention_handled_at ? "flag" : "doc"} />
                    </span>
                    <div className="tt">
                      <Link className="t" href={reportPath(r.id)} style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {r.summary}
                      </Link>
                      <div className="m">
                        <Chip href={clientPath(r.client_id)} name={r.client_name} color={KIND_COLOR.client} />
                        {r.companion_name ? <span>{r.companion_name}</span> : null}
                        <span>{formatRelativeDay(r.visit_date, today)}</span>
                        {r.needs_attention && !r.attention_handled_at ? (
                          <Pill color="var(--serious)" status>
                            Point d&apos;attention
                          </Pill>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty-t">Les rapports des intervenants arrivent ici après chaque intervention.</p>
              )}
            </Board>
            <Board color="var(--c2)" title="Alertes" count={alerts.length} more={<Link className="more" href={crm.alerts}>Voir tout →</Link>}>
              <HomeAlerts alerts={alerts.slice(0, 6).map(alertView)} />
            </Board>
          </div>

          <div className="kpis">
            <Kpi icon="user" color="var(--c1)" label="Clients actifs" value={active.length} detail={`dont ${plural(active.filter((c) => c.plan === "subscription").length, "régulier", "réguliers")}`} href={crm.clients} />
            <Kpi icon="calendar" color="var(--c3)" label="Interventions cette semaine" value={week.length} detail={`${week.filter((e) => e.status === "completed").length} réalisées · ${formatDuration(week.reduce((s, e) => s + e.duration_minutes, 0))} prévues`} href={crm.planning} />
            <Kpi icon="clock" color="var(--c4)" label="Heures réalisées ce mois-ci" value={monthMinutes ? formatDuration(monthMinutes) : "0 h"} detail={plural(month.length, "intervention", "interventions")} href={crm.stats} />
            <Kpi icon="doc" color="var(--c7)" label="Interventions avec rapport" value={done30.length ? `${Math.round((done30Reported / done30.length) * 100)} %` : "–"} detail={`${done30Reported} sur ${done30.length}, sur 30 jours`} href={crm.reports} />
          </div>
        </div>
      </div>
    </>
  );
}

/** The helper's page: the reports still to write, today's visits, then the days ahead. */
async function HelperHome({ user }: { user: CrmUser }) {
  const store = await getStore();
  const agenda = await store.agenda();
  const now = nowMs();
  const today = todayIso();
  const upcoming = agenda?.upcoming ?? [];
  const toReport = agenda?.to_report ?? [];
  const todays = upcoming.filter((v) => dayOf(v.starts_at) === today);
  const later = upcoming.filter((v) => dayOf(v.starts_at) > today && dayOf(v.starts_at) <= addDays(today, 14));
  const days = [...new Set(later.map((v) => dayOf(v.starts_at)))];

  return (
    <>
      <Topbar title="Ma journée" />
      <div className="content home">
        <div className="wrap">
          <header className="hello left">
            <p className="date-line">{formatLongDay(today)}</p>
            <h1>{hello(user.name)}</h1>
            <nav className="hello-stats" aria-label="Synthèse">
              <Stat href={crm.home} icon="calendar" color="var(--c3)" n={todays.length} label={todays.length === 1 ? "intervention aujourd'hui" : "interventions aujourd'hui"} />
              <Stat href={crm.reports} icon={toReport.length ? "edit" : "check"} color={toReport.length ? "var(--serious)" : "var(--good)"} n={toReport.length} label={toReport.length === 1 ? "rapport à écrire" : "rapports à écrire"} />
            </nav>
          </header>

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

          <h2 className="day-h is-today">
            Aujourd&apos;hui <span className="cnt">{plural(todays.length, "intervention", "interventions")}</span>
          </h2>
          {todays.length ? (
            <div className="cards">
              {todays.map((v) => (
                <VisitCard key={v.id} visit={v} client={v.client} now={now} />
              ))}
            </div>
          ) : (
            <p className="sec-empty">Pas d&apos;intervention aujourd&apos;hui.</p>
          )}

          {days.map((day) => (
            <section key={day}>
              <h2 className="day-h">
                {formatLongDay(day)} <span className="cnt">{formatRelativeDay(day, today)}</span>
              </h2>
              <div className="cards">
                {later
                  .filter((v) => dayOf(v.starts_at) === day)
                  .map((v) => (
                    <VisitCard key={v.id} visit={v} client={v.client} now={now} />
                  ))}
              </div>
            </section>
          ))}
          {!later.length ? <p className="sec-empty" style={{ marginTop: 18 }}>Rien d&apos;autre au planning des deux prochaines semaines.</p> : null}
        </div>
      </div>
    </>
  );
}
