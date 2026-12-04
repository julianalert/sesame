import Link from "next/link";
import type { ReactNode } from "react";
import { formatDuration, formatTime } from "@/i18n/format";
import { clientPath, newReportPath } from "@/lib/crm/paths";
import { telHref } from "@/lib/site";
import type { ClientCard, HelperVisit } from "@/lib/types";
import { Icon, Pill } from "./ui";

function Fact({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="fact">
      <Icon name={icon} />
      <span>{children}</span>
    </div>
  );
}

const mapsHref = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/** What a helper needs at the door: where, how to get in, who to call, what the person likes. */
export function ClientFacts({ client, place }: { client: ClientCard; place?: string | null }) {
  const address = place || client.address;
  return (
    <div className="facts">
      {address ? (
        <Fact icon="pin">
          <a href={mapsHref(address)} target="_blank" rel="noreferrer">
            {address}
          </a>
        </Fact>
      ) : null}
      {client.access_notes ? <Fact icon="key">{client.access_notes}</Fact> : null}
      {client.phone ? (
        <Fact icon="phone">
          <a href={telHref(client.phone)}>{client.phone}</a>
        </Fact>
      ) : null}
      {client.preferences ? <Fact icon="heart">{client.preferences}</Fact> : null}
      {client.emergency_contact_phone ? (
        <Fact icon="alert">
          À prévenir : {client.emergency_contact_name ? `${client.emergency_contact_name}, ` : ""}
          <a href={telHref(client.emergency_contact_phone)}>{client.emergency_contact_phone}</a>
        </Fact>
      ) : null}
    </div>
  );
}

/** One visit of the helper's day. */
export function VisitCard({ visit, client, now }: { visit: HelperVisit; client: ClientCard; now: number }) {
  const start = new Date(visit.starts_at).getTime();
  const end = start + visit.duration_minutes * 60_000;
  const cancelled = visit.status === "cancelled_client" || visit.status === "cancelled_team";
  const running = !cancelled && start <= now && now < end;
  const canReport = !cancelled && start <= now && !visit.has_report;
  return (
    <article className={"vcard" + (running ? " now" : "") + (cancelled ? " off" : "")}>
      <header className="vcard-h">
        <div className="when">
          <b>{formatTime(visit.starts_at)}</b>
          <span>{formatDuration(visit.duration_minutes)}</span>
        </div>
        <div className="who">
          <b>{client.full_name}</b>
          <span>{visit.activity || "Intervention"}</span>
        </div>
        {cancelled ? <Pill color="var(--c8)">Annulée</Pill> : running ? <Pill color="var(--accent)" status>En cours</Pill> : visit.has_report ? <Pill color="var(--c3)">Rapport fait</Pill> : null}
      </header>
      {cancelled ? null : <ClientFacts client={client} place={visit.meeting_place} />}
      <footer className="vcard-f">
        {canReport ? (
          <Link className="btn primary" href={newReportPath({ intervention: visit.id })}>
            <Icon name="edit" /> Écrire le rapport
          </Link>
        ) : null}
        <Link className="btn" href={clientPath(client.id)}>
          Fiche client
        </Link>
      </footer>
    </article>
  );
}
