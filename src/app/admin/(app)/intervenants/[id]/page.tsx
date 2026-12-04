import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttrPanel, type Field } from "@/components/crm/attrs";
import { Topbar } from "@/components/crm/chrome";
import { ReportCard } from "@/components/crm/report-card";
import { VisitRow } from "@/components/crm/visits";
import { Avatar, Chip, Icon, KIND_COLOR, Kpi, Pill, cssVars, plural } from "@/components/crm/ui";
import { addDays, dayOf, formatDuration, monthStartIso, nowMs, todayIso } from "@/i18n/format";
import { updateHelper } from "@/lib/actions/crm";
import { encounterStatusOptions } from "@/lib/crm/labels";
import { clientPath, crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions, reportView, visitView, weekStart } from "@/lib/crm/views";
import { telHref } from "@/lib/site";

export const metadata: Metadata = { title: "Fiche intervenant" };

export default async function HelperPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCrmStaff();
  const { id } = await params;
  const store = await getStore();
  const core = await store.core();
  const helper = core.companions.find((k) => k.id === id);
  if (!helper) notFound();
  const reports = await store.reports({ companionId: id, limit: 5 });

  const now = nowMs();
  const today = todayIso();
  const monday = weekStart(today);
  const mine = core.encounters.filter((e) => e.companion_id === id);
  const upcoming = mine.filter((e) => dayOf(e.starts_at) >= today && dayOf(e.starts_at) <= addDays(today, 14) && e.status === "scheduled").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const week = mine.filter((e) => (e.status === "scheduled" || e.status === "completed") && dayOf(e.starts_at) >= monday && dayOf(e.starts_at) < addDays(monday, 7));
  const month = mine.filter((e) => e.status === "completed" && e.starts_at >= monthStartIso());
  const done = mine.filter((e) => e.status === "completed" && dayOf(e.starts_at) >= addDays(today, -30));
  const missing = done.filter((e) => !core.reports.some((r) => r.encounter_id === e.id));
  const clients = core.clients.filter((c) => c.companion_id === id && c.plan_status !== "cancelled");

  const fields: Field[] = [
    { key: "full_name", label: "Nom", type: "text", icon: "title" },
    { key: "email", label: "E-mail de connexion", type: "email" },
    { key: "phone", label: "Téléphone", type: "tel" },
    { key: "bio", label: "Présentation", type: "textarea", placeholder: "Quelques mots, lus par le client" },
    { key: "active", label: "Actif", type: "yesno" },
  ];
  const values = { full_name: helper.full_name, email: helper.email ?? "", phone: helper.phone ?? "", bio: helper.bio ?? "", active: String(helper.active) };

  return (
    <>
      <Topbar title={helper.full_name} crumbs={[{ href: crm.helpers }]} avatar={{ name: helper.full_name, color: KIND_COLOR.helper }} />
      <div className="content">
        <div className="wrap">
          <header className="rec-head">
            <div className="rec-top">
              <Avatar name={helper.full_name} color={KIND_COLOR.helper} size="xl" />
              <div className="rec-t">
                <h1>{helper.full_name}</h1>
                <div className="meta">
                  <Pill color={helper.active ? "var(--c3)" : "var(--fg3)"} status>
                    {helper.active ? "Actif" : "Inactif"}
                  </Pill>
                  <span className="sep">·</span>
                  <span>
                    {helper.user_id
                      ? "Se connecte à l'espace équipe"
                      : helper.email
                        ? "Invité : l'accès s'ouvre à sa première connexion avec cet e-mail"
                        : "Sans e-mail : ne peut pas se connecter ni écrire de rapport"}
                  </span>
                </div>
              </div>
            </div>
            <div className="quick">
              <Link className="btn" href={`${crm.planning}?intervenant=${id}`}>
                <Icon name="calendar" /> Son planning
              </Link>
              <Link className="btn ghost" href={`${crm.reports}?intervenant=${id}`}>
                <Icon name="doc" /> Ses rapports
              </Link>
              {helper.phone ? (
                <a className="btn ghost" href={telHref(helper.phone)}>
                  <Icon name="phone" /> Appeler
                </a>
              ) : null}
            </div>
          </header>

          <div className="kpis">
            <Kpi icon="calendar" color="var(--c3)" label="Cette semaine" small value={week.length ? formatDuration(week.reduce((s, e) => s + e.duration_minutes, 0)) : "–"} detail={plural(week.length, "intervention", "interventions")} />
            <Kpi icon="clock" color="var(--c4)" label="Réalisé ce mois-ci" small value={month.length ? formatDuration(month.reduce((s, e) => s + (e.actual_minutes ?? e.duration_minutes), 0)) : "–"} detail={plural(month.length, "intervention", "interventions")} />
            <Kpi icon="doc" color={missing.length ? "var(--serious)" : "var(--c7)"} label="Rapports sur 30 jours" small value={done.length ? `${done.length - missing.length} / ${done.length}` : "–"} detail={missing.length ? plural(missing.length, "rapport manquant", "rapports manquants") : "Tous les rapports sont faits"} />
            <Kpi icon="user" color="var(--c1)" label="Clients attitrés" small value={clients.length} detail="dont il est l'intervenant référent" />
          </div>

          <div className="rec-grid">
            <div className="rec-main">
              <section>
                <h2 className="day-h" style={{ marginTop: 0 }}>
                  Deux prochaines semaines <span className="cnt">{plural(upcoming.length, "intervention", "interventions")}</span>
                </h2>
                {upcoming.length ? (
                  <div className="vlist">
                    {upcoming.map((e) => (
                      <VisitRow key={e.id} visit={visitView(e, core, now, true)} helpers={helperOptions(core)} statuses={encounterStatusOptions} />
                    ))}
                  </div>
                ) : (
                  <p className="sec-empty">Rien au planning.</p>
                )}
              </section>
              <section className="rsec" style={cssVars({ "--pc": "var(--c7)" })}>
                <h2 className="sec-h">
                  <Icon name="doc" /> Derniers rapports <span className="cnt">{reports.total}</span>
                </h2>
                {reports.items.length ? (
                  <ul className="tl" style={{ padding: "8px 0 6px" }}>
                    {reports.items.map((r) => (
                      <ReportCard key={r.id} report={reportView(r)} showClient clamp />
                    ))}
                  </ul>
                ) : (
                  <p className="sec-empty">Pas encore de rapport.</p>
                )}
              </section>
            </div>
            <aside className="rec-side">
              <AttrPanel title="Fiche" icon="user" color="var(--c6)" fields={fields} values={values} save={updateHelper.bind(null, id)} />
              <section className="rsec" style={cssVars({ "--pc": "var(--c1)" })}>
                <h2 className="sec-h">
                  <Icon name="user" /> Clients attitrés <span className="cnt">{clients.length}</span>
                </h2>
                {clients.length ? (
                  clients.map((c) => (
                    <div className="li" key={c.id}>
                      <Chip href={clientPath(c.id)} name={c.full_name} color={KIND_COLOR.client} />
                    </div>
                  ))
                ) : (
                  <p className="sec-empty">Aucun client attitré. Choisissez l&apos;intervenant dans la fiche du client.</p>
                )}
              </section>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
