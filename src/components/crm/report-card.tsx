import Link from "next/link";
import type { ReactNode } from "react";
import { clientPath } from "@/lib/crm/paths";
import { Chip, Icon, KIND_COLOR, Pill, cssVars } from "./ui";

/** A report ready to show: dates and labels are worked out on the server (`reportView`). */
export type ReportView = {
  id: string;
  href: string;
  day: string;
  clientId: string;
  clientName: string;
  helperName: string | null;
  duration: string | null;
  mood: { label: string; color: string } | null;
  services: string[];
  summary: string;
  internalNote: string | null;
  flagged: boolean;
  handled: boolean;
  draft: boolean;
  canEdit: boolean;
};

/**
 * One report in a timeline. `showClient` on lists that mix clients; `clamp`
 * shortens long texts on overview pages; `children` are the actions.
 */
export function ReportCard({
  report,
  showClient,
  clamp,
  children,
}: {
  report: ReportView;
  showClient?: boolean;
  clamp?: boolean;
  children?: ReactNode;
}) {
  const open = report.flagged && !report.handled;
  return (
    <li>
      <span className="tl-dot" style={cssVars({ "--pc": open ? "var(--serious)" : report.draft ? "var(--fg3)" : "var(--c7)" })} aria-hidden>
        <Icon name={open ? "flag" : "doc"} />
      </span>
      <article className={"rep" + (open ? " flag" : "")}>
        <header className="rep-h">
          <Link href={report.href}>
            <b>{report.day}</b>
          </Link>
          {showClient ? <Chip href={clientPath(report.clientId)} name={report.clientName} color={KIND_COLOR.client} /> : null}
          <span className="w">{[report.helperName, report.duration].filter(Boolean).join(" · ")}</span>
          <span className="end">
            {report.draft ? <Pill color="var(--fg3)">Brouillon</Pill> : null}
            {open ? (
              <Pill color="var(--serious)" status>
                Point d&apos;attention
              </Pill>
            ) : report.flagged ? (
              <Pill color="var(--c3)">Point traité</Pill>
            ) : null}
          </span>
        </header>
        <p className={"rep-b" + (clamp ? " clamp" : "")}>{report.summary}</p>
        {report.mood || report.services.length ? (
          <div className="rep-tags">
            {report.mood ? (
              <Pill color={report.mood.color} status>
                {report.mood.label}
              </Pill>
            ) : null}
            {report.services.map((name) => (
              <span className="tag" key={name}>
                {name}
              </span>
            ))}
          </div>
        ) : null}
        {report.internalNote ? (
          <div className="rep-note">
            <Icon name="lock" />
            <span>
              <b>Pour l&apos;équipe : </b>
              {report.internalNote}
            </span>
          </div>
        ) : null}
        {children ? <footer className="rep-f">{children}</footer> : null}
      </article>
    </li>
  );
}
