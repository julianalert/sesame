import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttrPanel, type Field } from "@/components/crm/attrs";
import { Topbar } from "@/components/crm/chrome";
import { PlanVisitButton } from "@/components/crm/forms";
import { ClientFacts } from "@/components/crm/helper";
import { CloseRequestButton, NoteComposer } from "@/components/crm/leads";
import { ReportCard } from "@/components/crm/report-card";
import { ReportActions } from "@/components/crm/reports";
import { TaskComposer, TaskRow } from "@/components/crm/tasks";
import { VisitRow } from "@/components/crm/visits";
import { Avatar, Icon, KIND_COLOR, Kpi, Pager, Pill, cssVars, plural } from "@/components/crm/ui";
import { dayOf, formatDate, formatDuration, formatLongDay, formatPrice, formatRelativeDay, formatShortDateTime, formatTime, monthStartIso, nowMs, todayIso } from "@/i18n/format";
import { updateClient } from "@/lib/actions/crm";
import { computeAlerts, openAlerts } from "@/lib/crm/alerts";
import {
  encounterStatus,
  encounterStatusOptions,
  frequencyOptions,
  offerOf,
  offerOptions,
  plan,
  planOptions,
  planStatus,
  planStatusOptions,
  requestKind,
} from "@/lib/crm/labels";
import { clientPath, crm, newReportPath } from "@/lib/crm/paths";
import { requireCrm } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions, reportView, visitChoices, visitView } from "@/lib/crm/views";
import { telHref } from "@/lib/site";
import type { Client } from "@/lib/types";

export const metadata: Metadata = { title: "Fiche client" };

const PER_PAGE = 10;
const TABS = [
  { key: "", label: "Vue d'ensemble", icon: "home" },
  { key: "interventions", label: "Interventions", icon: "calendar" },
  { key: "rapports", label: "Rapports", icon: "doc" },
  { key: "suivi", label: "Suivi", icon: "note" },
] as const;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ClientPage({ params, searchParams }: Props) {
  const user = await requireCrm();
  const { id } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  return user.isStaff ? <StaffClient id={id} tab={typeof sp.onglet === "string" ? sp.onglet : ""} page={page} /> : <HelperClientPage id={id} page={page} />;
}

const values = (client: Client): Record<string, string> =>
  Object.fromEntries(Object.entries(client).map(([key, value]) => [key, value == null ? "" : String(value)]));

async function StaffClient({ id, tab, page }: { id: string; tab: string; page: number }) {
  const store = await getStore();
  const core = await store.core();
  const client = core.clients.find((c) => c.id === id);
  if (!client) notFound();
  const current = TABS.find((t) => t.key === tab)?.key ?? "";

  const [encounters, requests, notes, reports] = await Promise.all([
    store.clientEncounters(id),
    store.clientRequests(id),
    store.notes({ client_id: id }),
    store.reports({ clientId: id, limit: current === "rapports" ? PER_PAGE : 3, offset: current === "rapports" ? (page - 1) * PER_PAGE : 0 }),
  ]);
  const now = nowMs();
  const today = todayIso();
  const helpers = helperOptions(core);
  const helperName = client.companion_id ? core.companions.find((k) => k.id === client.companion_id)?.full_name : null;
  const upcoming = encounters.filter((e) => new Date(e.starts_at).getTime() > now && e.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = encounters.filter((e) => new Date(e.starts_at).getTime() <= now);
  const monthStart = monthStartIso();
  const monthDone = encounters.filter((e) => e.status === "completed" && e.starts_at >= monthStart);
  const tasks = core.tasks.filter((t) => t.client_id === id && !t.done);
  const openRequests = requests.filter((r) => r.status === "open");
  const alerts = openAlerts(computeAlerts(core)).filter((a) => a.clientId === id);
  const offer = offerOf(client.offer);
  const href = (key: string, extra = "") => `${clientPath(id)}${key ? `?onglet=${key}` : ""}${extra}`;
  const counts: Record<string, number | undefined> = { interventions: encounters.length, rapports: reports.total, suivi: openRequests.length + tasks.length || undefined };
  const save = updateClient.bind(null, id);

  const contact: Field[] = [
    { key: "full_name", label: "Nom", type: "text", icon: "title" },
    { key: "phone", label: "Téléphone", type: "tel" },
    { key: "email", label: "E-mail", type: "email", placeholder: "Ouvre l'espace client" },
    { key: "address", label: "Adresse", type: "text", icon: "pin" },
    { key: "access_notes", label: "Accès au domicile", type: "textarea", icon: "key", placeholder: "Code, étage, clés…" },
    { key: "preferences", label: "À savoir", type: "textarea", icon: "heart", placeholder: "Habitudes, préférences, matériel sur place…" },
    { key: "emergency_contact_name", label: "Nom", type: "text", icon: "user", group: "Personne à prévenir" },
    { key: "emergency_contact_phone", label: "Téléphone", type: "tel" },
  ];
  const formula: Field[] = [
    { key: "offer", label: "Offre", type: "select", options: offerOptions, none: "À définir" },
    { key: "plan", label: "Formule", type: "select", options: planOptions, icon: "repeat" },
    { key: "plan_status", label: "Statut", type: "select", options: planStatusOptions, status: true },
    { key: "companion_id", label: "Intervenant attitré", type: "select", options: helpers, none: "À définir", icon: "team" },
    { key: "frequency", label: "Rythme", type: "select", options: frequencyOptions, none: "À définir", icon: "clock" },
    { key: "encounter_minutes", label: "Durée (minutes)", type: "number", step: "15" },
    { key: "monthly_price", label: "Tarif mensuel (€)", type: "number", step: "0.01", icon: "euro" },
    { key: "plan_started_at", label: "Début", type: "date" },
  ];
  const payer: Field[] = [
    { key: "payer_name", label: "Nom", type: "text", icon: "user" },
    { key: "payer_email", label: "E-mail", type: "email", placeholder: "Ouvre l'espace du payeur" },
    { key: "payer_phone", label: "Téléphone", type: "tel" },
    { key: "share_reports_with_payer", label: "Lit les rapports", type: "yesno", icon: "eye" },
  ];

  return (
    <>
      <Topbar title={client.full_name} crumbs={[{ href: crm.clients }]} avatar={{ name: client.full_name, color: KIND_COLOR.client }} />
      <div className="content">
        <div className="wrap">
          <header className="rec-head">
            <div className="rec-top">
              <Avatar name={client.full_name} color={KIND_COLOR.client} size="xl" />
              <div className="rec-t">
                <h1>{client.full_name}</h1>
                <div className="meta">
                  <Pill color={planStatus[client.plan_status].color} status>
                    {planStatus[client.plan_status].label}
                  </Pill>
                  {offer ? <Pill color={offer.color}>{offer.label}</Pill> : null}
                  <Pill color={plan[client.plan].color}>{plan[client.plan].label}</Pill>
                  <span className="sep">·</span>
                  <span>{helperName ? `Suivi par ${helperName}` : "Sans intervenant attitré"}</span>
                  <span className="sep">·</span>
                  <span>Client depuis le {formatDate(client.created_at)}</span>
                  <span className="sep">·</span>
                  <span>{client.user_id ? "Espace client actif" : client.email ? "Espace client pas encore ouvert" : "Pas d'e-mail : pas d'espace client"}</span>
                </div>
              </div>
            </div>
            <div className="quick">
              <PlanVisitButton choices={visitChoices(core)} clientId={id} label="Planifier une intervention" />
              <Link className="btn ghost" href={newReportPath({ client: id })}>
                <Icon name="edit" /> Écrire un rapport
              </Link>
              {client.phone ? (
                <a className="btn ghost" href={telHref(client.phone)}>
                  <Icon name="phone" /> Appeler
                </a>
              ) : null}
              {client.email ? (
                <a className="btn ghost" href={`mailto:${client.email}`}>
                  <Icon name="mail" /> Écrire
                </a>
              ) : null}
            </div>
          </header>

          <nav className="rtabs" aria-label="Sections de la fiche">
            {TABS.map((t) => (
              <Link key={t.key} href={href(t.key)} className={"rtab" + (t.key === current ? " on" : "")} aria-current={t.key === current ? "page" : undefined} scroll={false}>
                <Icon name={t.icon} /> {t.label}
                {counts[t.key] != null ? <span className="n">{counts[t.key]}</span> : null}
              </Link>
            ))}
          </nav>

          {current === "" ? (
            <>
              {alerts.length ? (
                <div className="acc-alert" role="status">
                  <Icon name="alert" />
                  <span>
                    <b>{plural(alerts.length, "alerte", "alertes")} :</b> {alerts.map((a) => a.title.replace(` : ${client.full_name}`, "")).join(" · ")}
                  </span>
                  <Link className="btn sm" href={crm.alerts}>
                    Voir
                  </Link>
                </div>
              ) : null}
              <div className="kpis">
                <Kpi icon="calendar" color="var(--c3)" label="Prochaine intervention" small value={upcoming[0] ? formatRelativeDay(dayOf(upcoming[0].starts_at), today) : "–"} detail={upcoming[0] ? formatShortDateTime(upcoming[0].starts_at) : "Rien de planifié"} />
                <Kpi icon="clock" color="var(--c4)" label="Ce mois-ci" small value={monthDone.length ? formatDuration(monthDone.reduce((s, e) => s + (e.actual_minutes ?? e.duration_minutes), 0)) : "–"} detail={plural(monthDone.length, "intervention réalisée", "interventions réalisées")} />
                <Kpi icon="doc" color="var(--c7)" label="Dernier rapport" small value={reports.items[0] ? formatRelativeDay(reports.items[0].visit_date, today) : "–"} detail={plural(reports.total, "rapport", "rapports")} />
                <Kpi icon="euro" color="var(--c1)" label="Tarif mensuel" small value={client.monthly_price != null ? formatPrice(client.monthly_price) : "–"} detail={frequencyOptions.find((f) => f.value === client.frequency)?.label ?? "Rythme à définir"} />
              </div>
              <div className="rec-grid">
                <div className="rec-main">
                  <section className="rsec" style={cssVars({ "--pc": "var(--c3)" })}>
                    <h2 className="sec-h">
                      <Icon name="calendar" /> Prochaines interventions <span className="cnt">{upcoming.length}</span>
                      <span className="end">
                        <Link className="btn sm ghost" href={href("interventions")} scroll={false}>
                          Tout voir →
                        </Link>
                      </span>
                    </h2>
                    {upcoming.length ? (
                      upcoming.slice(0, 5).map((e) => (
                        <div className="li" key={e.id}>
                          <Icon name="clock" />
                          <span className="n">
                            {formatLongDay(dayOf(e.starts_at))} à {formatTime(e.starts_at)}
                            <span className="muted"> · {formatDuration(e.duration_minutes)}{e.activity ? ` · ${e.activity}` : ""}</span>
                          </span>
                          <span className="s">{core.companions.find((k) => k.id === e.companion_id)?.full_name ?? <span className="late">Sans intervenant</span>}</span>
                        </div>
                      ))
                    ) : (
                      <p className="sec-empty">Aucune intervention planifiée.</p>
                    )}
                  </section>

                  <section className="rsec" style={cssVars({ "--pc": "var(--c7)" })}>
                    <h2 className="sec-h">
                      <Icon name="doc" /> Derniers rapports <span className="cnt">{reports.total}</span>
                      <span className="end">
                        <Link className="btn sm ghost" href={href("rapports")} scroll={false}>
                          Tout voir →
                        </Link>
                      </span>
                    </h2>
                    {reports.items.length ? (
                      <ul className="tl" style={{ padding: "8px 0 6px" }}>
                        {reports.items.map((r) => (
                          <ReportCard key={r.id} report={reportView(r)} clamp />
                        ))}
                      </ul>
                    ) : (
                      <p className="sec-empty">Pas encore de rapport. L&apos;intervenant en écrit un après chaque intervention : le client le lit dans son espace.</p>
                    )}
                  </section>

                  <section className="rsec" style={cssVars({ "--pc": "var(--accent)" })}>
                    <h2 className="sec-h">
                      <Icon name="check" /> Tâches <span className="cnt">{plural(tasks.length, "ouverte", "ouvertes")}</span>
                    </h2>
                    {tasks.length ? tasks.map((t) => <TaskRow key={t.id} task={t} />) : <p className="sec-empty">Aucune tâche ouverte.</p>}
                    <TaskComposer clientId={id} compact />
                  </section>
                </div>
                <aside className="rec-side">
                  <AttrPanel title="Coordonnées et domicile" icon="user" color="var(--c1)" fields={contact} values={values(client)} save={save} />
                  <AttrPanel title="Formule" icon="repeat" color="var(--c3)" fields={formula} values={values(client)} save={save} />
                  <AttrPanel title="Payeur, s'il est différent" icon="euro" color="var(--c6)" fields={payer} values={values(client)} save={save} />
                </aside>
              </div>
            </>
          ) : null}

          {current === "interventions" ? (
            <div className="acc-tab">
              <section>
                <h2 className="day-h" style={{ marginTop: 0 }}>
                  À venir <span className="cnt">{upcoming.length}</span>
                </h2>
                {upcoming.length ? (
                  <div className="vlist">
                    {upcoming.map((e) => (
                      <VisitRow key={e.id} visit={visitView(e, core, now, true)} helpers={helpers} statuses={encounterStatusOptions} hideClient />
                    ))}
                  </div>
                ) : (
                  <p className="sec-empty">Aucune intervention planifiée.</p>
                )}
              </section>
              <section>
                <h2 className="day-h" style={{ marginTop: 0 }}>
                  Passées <span className="cnt">{past.length}</span>
                </h2>
                {past.length ? (
                  <div className="vlist">
                    {past.slice(0, 60).map((e) => (
                      <VisitRow key={e.id} visit={visitView(e, core, now, true)} helpers={helpers} statuses={encounterStatusOptions} hideClient />
                    ))}
                  </div>
                ) : (
                  <p className="sec-empty">Pas encore d&apos;intervention.</p>
                )}
                {past.length > 60 ? <p className="fig-note">Les 60 plus récentes sur {past.length}.</p> : null}
              </section>
            </div>
          ) : null}

          {current === "rapports" ? (
            <div className="acc-tab">
              {reports.items.length ? (
                <ul className="tl">
                  {reports.items.map((r) => (
                    <ReportCard key={r.id} report={reportView(r)}>
                      <ReportActions id={r.id} canEdit canDelete canHandle={r.needs_attention && !r.attention_handled_at} />
                    </ReportCard>
                  ))}
                </ul>
              ) : (
                <p className="sec-empty">Pas encore de rapport pour ce client.</p>
              )}
              <Pager page={page} total={reports.total} perPage={PER_PAGE} href={(n) => href("rapports", n > 1 ? `&page=${n}` : "")} label="Pages des rapports" />
            </div>
          ) : null}

          {current === "suivi" ? (
            <div className="rec-grid acc-tab">
              <div className="rec-main">
                <section className="rsec" style={cssVars({ "--pc": "var(--c7)" })}>
                  <h2 className="sec-h">
                    <Icon name="note" /> Notes internes <span className="cnt">{notes.length}</span>
                  </h2>
                  <NoteComposer target={{ client_id: id }} />
                  {notes.length ? (
                    notes.map((n) => (
                      <div className="act" key={n.id}>
                        <span className="ic">
                          <Icon name="note" />
                        </span>
                        <div className="ab">
                          <div className="ah">
                            <span className="w">{formatShortDateTime(n.created_at)}</span>
                          </div>
                          <p>{n.body}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="sec-empty">Aucune note. Le client ne voit jamais ces notes.</p>
                  )}
                </section>
              </div>
              <aside className="rec-side">
                <section className="rsec" style={cssVars({ "--pc": "var(--c2)" })}>
                  <h2 className="sec-h">
                    <Icon name="inbox" /> Demandes du client <span className="cnt">{plural(openRequests.length, "en attente", "en attente")}</span>
                  </h2>
                  {requests.length ? (
                    requests.slice(0, 12).map((r) => (
                      <div className="act" key={r.id}>
                        <span className="ic">
                          <Icon name={r.status === "open" ? "clock" : "tick"} />
                        </span>
                        <div className="ab">
                          <div className="ah">
                            <b>{requestKind[r.kind]}</b>
                            <span className="w">{formatShortDateTime(r.created_at)}</span>
                          </div>
                          {r.preferred_time ? <p className="muted">Souhaité : {r.preferred_time}</p> : null}
                          {r.message ? <p>{r.message}</p> : null}
                        </div>
                        {r.status === "open" ? <CloseRequestButton id={r.id} /> : null}
                      </div>
                    ))
                  ) : (
                    <p className="sec-empty">Aucune demande envoyée depuis l&apos;espace client.</p>
                  )}
                </section>
                <section className="rsec" style={cssVars({ "--pc": "var(--accent)" })}>
                  <h2 className="sec-h">
                    <Icon name="check" /> Tâches <span className="cnt">{plural(tasks.length, "ouverte", "ouvertes")}</span>
                  </h2>
                  {tasks.length ? tasks.map((t) => <TaskRow key={t.id} task={t} />) : <p className="sec-empty">Aucune tâche ouverte.</p>}
                  <TaskComposer clientId={id} compact />
                </section>
              </aside>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

/** What a helper sees of a client: what the visit needs, their visits and the reports. Nothing about money. */
async function HelperClientPage({ id, page }: { id: string; page: number }) {
  const store = await getStore();
  const client = await store.helperClient(id);
  if (!client) notFound();
  const reports = await store.reports({ clientId: id, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const now = nowMs();
  const upcoming = client.encounters.filter((e) => new Date(e.starts_at).getTime() > now && e.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const toReport = client.encounters.filter((e) => new Date(e.starts_at).getTime() <= now && !e.has_report && (e.status === "scheduled" || e.status === "completed"));
  const offer = offerOf(client.offer);

  return (
    <>
      <Topbar title={client.full_name} crumbs={[{ href: crm.clients, label: "Mes clients" }]} avatar={{ name: client.full_name, color: KIND_COLOR.client }} />
      <div className="content">
        <div className="wrap">
          <header className="rec-head">
            <div className="rec-top">
              <Avatar name={client.full_name} color={KIND_COLOR.client} size="xl" />
              <div className="rec-t">
                <h1>{client.full_name}</h1>
                <div className="meta">{offer ? <Pill color={offer.color}>{offer.label}</Pill> : null}</div>
              </div>
            </div>
            <div className="quick">
              <Link className="btn primary" href={newReportPath({ client: id })}>
                <Icon name="edit" /> Écrire un rapport
              </Link>
              {client.phone ? (
                <a className="btn ghost" href={telHref(client.phone)}>
                  <Icon name="phone" /> Appeler
                </a>
              ) : null}
            </div>
          </header>
          <div className="rec-grid">
            <div className="rec-main">
              {toReport.length ? (
                <section className="rsec" style={cssVars({ "--pc": "var(--serious)" })}>
                  <h2 className="sec-h">
                    <Icon name="edit" /> Rapports à écrire <span className="cnt">{toReport.length}</span>
                  </h2>
                  {toReport.map((e) => (
                    <div className="li" key={e.id}>
                      <span className="n">
                        {formatShortDateTime(e.starts_at)}
                        {e.activity ? <span className="muted"> · {e.activity}</span> : null}
                      </span>
                      <Link className="btn sm primary" href={newReportPath({ intervention: e.id })}>
                        Écrire
                      </Link>
                    </div>
                  ))}
                </section>
              ) : null}
              <section className="rsec" style={cssVars({ "--pc": "var(--c7)" })}>
                <h2 className="sec-h">
                  <Icon name="doc" /> Rapports <span className="cnt">{reports.total}</span>
                </h2>
                {reports.items.length ? (
                  <ul className="tl" style={{ padding: "8px 0 6px" }}>
                    {reports.items.map((r) => (
                      <ReportCard key={r.id} report={reportView(r)}>
                        <ReportActions id={r.id} canEdit={r.can_edit} canDelete={false} canHandle={false} />
                      </ReportCard>
                    ))}
                  </ul>
                ) : (
                  <p className="sec-empty">Pas encore de rapport pour ce client.</p>
                )}
                <Pager page={page} total={reports.total} perPage={PER_PAGE} href={(n) => `${clientPath(id)}${n > 1 ? `?page=${n}` : ""}`} label="Pages des rapports" />
              </section>
            </div>
            <aside className="rec-side">
              <section className="rsec" style={cssVars({ "--pc": "var(--c1)" })}>
                <h2 className="sec-h">
                  <Icon name="pin" /> Sur place
                </h2>
                <div style={{ padding: "8px 0 6px" }}>
                  <ClientFacts client={client} />
                </div>
              </section>
              <section className="rsec" style={cssVars({ "--pc": "var(--c3)" })}>
                <h2 className="sec-h">
                  <Icon name="calendar" /> Prochaines interventions <span className="cnt">{upcoming.length}</span>
                </h2>
                {upcoming.length ? (
                  upcoming.slice(0, 8).map((e) => (
                    <div className="li" key={e.id}>
                      <Icon name="clock" />
                      <span className="n">
                        {formatShortDateTime(e.starts_at)}
                        <span className="muted"> · {formatDuration(e.duration_minutes)}</span>
                      </span>
                      <span className="s">{e.activity ?? encounterStatus[e.status].label}</span>
                    </div>
                  ))
                ) : (
                  <p className="sec-empty">Rien de planifié avec vous pour l&apos;instant.</p>
                )}
              </section>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
