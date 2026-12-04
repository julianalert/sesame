import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Topbar } from "@/components/crm/chrome";
import { ConvertLeadButton, LeadStatusSelect, NoteComposer } from "@/components/crm/leads";
import { TaskComposer, TaskRow } from "@/components/crm/tasks";
import { Avatar, Icon, KIND_COLOR, Pill, cssVars, plural } from "@/components/crm/ui";
import { serviceName } from "@/content/services";
import { formatShortDateTime } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { fit, leadStatusOptions, offerOf } from "@/lib/crm/labels";
import { clientPath, crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { zoneLabel } from "@/lib/labels";
import type { TimePref } from "@/lib/quiz";
import { telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = { title: "Demande" };

function Line({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div className="attr">
      <label title={label}>
        <Icon name={icon} />
        <span>{label}</span>
      </label>
      <div className="ro">{children}</div>
    </div>
  );
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCrmStaff();
  const { id } = await params;
  const store = await getStore();
  const core = await store.core();
  const lead = core.leads.find((l) => l.id === id);
  if (!lead) notFound();
  const notes = await store.notes({ lead_id: id });
  const tasks = core.tasks.filter((t) => t.lead_id === id && !t.done);
  const q = dict.quiz;
  const forOther = lead.requester_type !== "self";
  const offer = offerOf(lead.offer);
  const services = lead.activities.map(serviceName);

  return (
    <>
      <Topbar title={lead.full_name} crumbs={[{ href: crm.leads }]} avatar={{ name: lead.full_name, color: KIND_COLOR.lead }} />
      <div className="content">
        <div className="wrap">
          <header className="rec-head">
            <div className="rec-top">
              <Avatar name={lead.full_name} color={KIND_COLOR.lead} size="xl" />
              <div className="rec-t">
                <h1>{lead.full_name}</h1>
                <div className="meta">
                  <LeadStatusSelect id={lead.id} status={lead.status} statuses={leadStatusOptions} />
                  <Pill color={fit[lead.fit].color}>{fit[lead.fit].label}</Pill>
                  {offer ? <Pill color={offer.color}>{offer.label}</Pill> : null}
                  <span className="sep">·</span>
                  <span>Reçue le {formatShortDateTime(lead.created_at)}</span>
                </div>
              </div>
            </div>
            <div className="quick">
              {lead.client_id ? (
                <Link className="btn primary" href={clientPath(lead.client_id)}>
                  <Icon name="user" /> Ouvrir la fiche client
                </Link>
              ) : (
                <ConvertLeadButton id={lead.id} />
              )}
              <a className="btn ghost" href={telHref(lead.phone)}>
                <Icon name="phone" /> Appeler
              </a>
              {lead.contact_method === "whatsapp" ? (
                <a className="btn ghost" href={whatsappHref(lead.phone)} target="_blank" rel="noreferrer">
                  <Icon name="note" /> WhatsApp
                </a>
              ) : null}
              {lead.email ? (
                <a className="btn ghost" href={`mailto:${lead.email}`}>
                  <Icon name="mail" /> Écrire
                </a>
              ) : null}
            </div>
          </header>

          <div className="rec-grid">
            <div className="rec-main">
              <section className="rsec props" style={cssVars({ "--pc": "var(--c2)" })}>
                <h2 className="sec-h">
                  <Icon name="inbox" /> Sa demande
                </h2>
                <div className="attrs">
                  <Line icon="select" label="Offre">{offer?.label ?? "À définir"}</Line>
                  <Line icon="check" label="Services souhaités">{services.length ? services.join(", ") : "Non précisé"}</Line>
                  {lead.activity_other ? <Line icon="text" label="Autre idée">{lead.activity_other}</Line> : null}
                  <Line icon="pin" label="Ville">{zoneLabel(lead.zone)}</Line>
                  <Line icon="repeat" label="Fréquence">{q.rhythm.options[lead.rhythm]}</Line>
                  <Line icon="clock" label="Moment">{lead.time_prefs.map((key) => q.time.options[key as TimePref] ?? key).join(", ") || "Non précisé"}</Line>
                  <Line icon="arrow-right" label="Sorties">{q.mobility.options[lead.mobility]}</Line>
                  {lead.message ? <Line icon="note" label="Message">{lead.message}</Line> : null}
                </div>
              </section>

              <section className="rsec" style={cssVars({ "--pc": "var(--c7)" })}>
                <h2 className="sec-h">
                  <Icon name="note" /> Notes internes <span className="cnt">{notes.length}</span>
                </h2>
                <NoteComposer target={{ lead_id: id }} />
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
                  <p className="sec-empty">Notez ici vos appels et la suite prévue.</p>
                )}
              </section>
            </div>

            <aside className="rec-side">
              <section className="rsec props" style={cssVars({ "--pc": "var(--c1)" })}>
                <h2 className="sec-h">
                  <Icon name="user" /> Contact
                </h2>
                <div className="attrs">
                  <Line icon="user" label="Demandeur">
                    {lead.full_name} · {q.who.options[lead.requester_type]}
                  </Line>
                  <Line icon="phone" label="Téléphone">
                    <a href={telHref(lead.phone)}>{lead.phone}</a>
                  </Line>
                  <Line icon="at" label="E-mail">{lead.email ? <a href={`mailto:${lead.email}`}>{lead.email}</a> : "Non renseigné"}</Line>
                  <Line icon="note" label="Contact préféré">{q.contact.methods[lead.contact_method]}</Line>
                  {forOther ? (
                    <>
                      <Line icon="heart" label="Pour">{lead.beneficiary_name ?? "Non précisé"}</Line>
                      <Line icon="info" label="Au courant">{lead.beneficiary_aware === null ? "Non précisé" : lead.beneficiary_aware ? "Oui" : "Pas encore"}</Line>
                    </>
                  ) : null}
                  {lead.source ? <Line icon="globe" label="Origine">{lead.source}</Line> : null}
                </div>
              </section>

              <section className="rsec" style={cssVars({ "--pc": "var(--accent)" })}>
                <h2 className="sec-h">
                  <Icon name="check" /> Tâches <span className="cnt">{plural(tasks.length, "ouverte", "ouvertes")}</span>
                </h2>
                {tasks.length ? tasks.map((t) => <TaskRow key={t.id} task={t} />) : <p className="sec-empty">Aucune tâche. Par exemple : « Rappeler jeudi matin ».</p>}
                <TaskComposer leadId={id} compact />
              </section>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
