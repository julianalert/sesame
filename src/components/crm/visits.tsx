"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDuration, formatTime } from "@/i18n/format";
import { deleteVisit, updateVisit } from "@/lib/actions/crm";
import type { Option } from "@/lib/crm/labels";
import { clientPath, newReportPath, reportPath } from "@/lib/crm/paths";
import type { EncounterStatus } from "@/lib/types";
import { Chip, Icon, KIND_COLOR, Pill } from "./ui";
import { ConfirmModal, useAct } from "./workspace";

export type VisitView = {
  id: string;
  startsAt: string;
  minutes: number;
  status: EncounterStatus;
  activity: string | null;
  place: string | null;
  client: { id: string; name: string };
  helperId: string | null;
  /** Its report, when one was written. */
  reportId: string | null;
  /** Started already: it can be closed and reported. */
  past: boolean;
  /** Shown instead of the time on lists that span several days. */
  day?: string;
};

/** One visit, as the office sees it: who, when, and the two things that change (status, helper). */
export function VisitRow({
  visit,
  helpers,
  statuses,
  hideClient,
}: {
  visit: VisitView;
  helpers: Option[];
  statuses: Option[];
  hideClient?: boolean;
}) {
  const [run, pending] = useAct();
  const [confirm, setConfirm] = useState(false);
  const cancelled = visit.status === "cancelled_client" || visit.status === "cancelled_team";
  const status = statuses.find((s) => s.value === visit.status);
  return (
    <div className={"vrow" + (cancelled ? " off" : "")}>
      <div className={"vtime" + (visit.day ? " wd" : "")}>
        <b>{formatTime(visit.startsAt)}</b>
        <span>{visit.day ?? formatDuration(visit.minutes)}</span>
      </div>
      <div className="tt">
        <div className="t">
          {hideClient ? (
            <span>{visit.activity || "Intervention"}</span>
          ) : (
            <Chip href={clientPath(visit.client.id)} name={visit.client.name} color={KIND_COLOR.client} />
          )}
          {status ? (
            <Pill color={status.color} status>
              {status.label}
            </Pill>
          ) : null}
        </div>
        <div className="m">
          {visit.day ? <span>{formatDuration(visit.minutes)}</span> : null}
          {!hideClient && visit.activity ? <span>{visit.activity}</span> : null}
          {visit.place ? (
            <span>
              <Icon name="pin" /> {visit.place}
            </span>
          ) : null}
          {!visit.helperId && !cancelled ? <span className="late">Sans intervenant</span> : null}
        </div>
      </div>
      <div className="end">
        <select
          className="mini-sel"
          aria-label="Intervenant"
          value={visit.helperId ?? ""}
          disabled={pending}
          onChange={(e) => run(() => updateVisit(visit.id, { companion_id: e.target.value }), { done: "Intervenant mis à jour." })}
        >
          <option value="">À attribuer</option>
          {helpers.map((h) => (
            <option key={h.value} value={h.value}>
              {h.label}
            </option>
          ))}
        </select>
        <select
          className="mini-sel"
          aria-label="Statut"
          value={visit.status}
          disabled={pending}
          onChange={(e) => run(() => updateVisit(visit.id, { status: e.target.value }), { done: "Statut mis à jour." })}
        >
          {statuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {visit.reportId ? (
          <Link className="btn sm" href={reportPath(visit.reportId)}>
            <Icon name="doc" /> Rapport
          </Link>
        ) : visit.past && !cancelled ? (
          <Link className="btn sm" href={newReportPath({ intervention: visit.id })}>
            <Icon name="edit" /> Rapport
          </Link>
        ) : null}
        <button type="button" className="ibtn sm" title="Supprimer" aria-label="Supprimer l'intervention" onClick={() => setConfirm(true)}>
          <Icon name="trash" />
        </button>
      </div>
      {confirm ? (
        <ConfirmModal
          question={`Supprimer cette intervention chez ${visit.client.name} ? Pour une annulation, changez plutôt son statut : elle reste dans l'historique.`}
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            run(() => deleteVisit(visit.id), { done: "Intervention supprimée." });
          }}
        />
      ) : null}
    </div>
  );
}
