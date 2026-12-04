"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { dismissAlert, restoreAlert } from "@/lib/actions/crm";
import { Board, Empty, Icon, cssVars } from "./ui";
import { useAct } from "./workspace";

/** An alert ready to show: the rule's icon and the severity's colour are worked out on the server. */
export type AlertView = {
  key: string;
  sev: string;
  icon: string;
  color: string;
  title: string;
  detail: string;
  href: string;
  dismissed: boolean;
};
export type SeverityView = { sev: string; label: string; color: string };

export function AlertRow({ alert, children }: { alert: AlertView; children?: ReactNode }) {
  const router = useRouter();
  const open = () => router.push(alert.href);
  return (
    <div className={"alert" + (alert.dismissed ? " read" : "")} onClick={open} role="link" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && open()}>
      <span className="atile" style={cssVars({ "--pc": alert.color })} aria-hidden>
        <Icon name={alert.icon} />
      </span>
      <div className="at">
        <b>{alert.title}</b>
        <span>{alert.detail}</span>
      </div>
      {children}
    </div>
  );
}

/** The few most urgent alerts, on the home page. */
export function HomeAlerts({ alerts }: { alerts: AlertView[] }) {
  if (!alerts.length) return <p className="empty-t">Aucune alerte : tout est en ordre.</p>;
  return (
    <>
      {alerts.map((a) => (
        <AlertRow key={a.key} alert={a} />
      ))}
    </>
  );
}

export function AlertList({ alerts, severities }: { alerts: AlertView[]; severities: SeverityView[] }) {
  const [tab, setTab] = useState<"open" | "dismissed">("open");
  const [run, pending] = useAct();
  const shown = alerts.filter((a) => a.dismissed === (tab === "dismissed"));
  const stop = (e: React.MouseEvent | React.KeyboardEvent) => e.stopPropagation();
  const tabs: Array<["open" | "dismissed", string]> = [
    ["open", "Ouvertes"],
    ["dismissed", "Ignorées"],
  ];
  return (
    <>
      <div className="viewbar">
        <div className="vtabs" role="group" aria-label="Statut">
          {tabs.map(([key, label]) => (
            <button type="button" key={key} className={"vtab" + (tab === key ? " on" : "")} aria-pressed={tab === key} onClick={() => setTab(key)}>
              {label} <span className="n">{alerts.filter((a) => a.dismissed === (key === "dismissed")).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="boards">
        {shown.length ? (
          severities
            .filter((s) => shown.some((a) => a.sev === s.sev))
            .map((s) => {
              const group = shown.filter((a) => a.sev === s.sev);
              return (
                <Board key={s.sev} color={s.color} title={s.label} count={group.length}>
                  {group.map((a) => (
                    <AlertRow key={a.key} alert={a}>
                      {a.dismissed ? (
                        <button
                          type="button"
                          className="btn sm"
                          disabled={pending}
                          onClick={(e) => (stop(e), run(() => restoreAlert(a.key), { done: "Alerte rétablie." }))}
                          onKeyDown={stop}
                        >
                          Rétablir
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="x ibtn sm"
                          title="Ignorer cette alerte"
                          aria-label={`Ignorer l'alerte : ${a.title}`}
                          disabled={pending}
                          onClick={(e) => (stop(e), run(() => dismissAlert(a.key), { done: "Alerte ignorée." }))}
                          onKeyDown={stop}
                        >
                          <Icon name="x" />
                        </button>
                      )}
                    </AlertRow>
                  ))}
                </Board>
              );
            })
        ) : tab === "open" ? (
          <Empty title="Aucune alerte ouverte">Tout est en ordre.</Empty>
        ) : (
          <Empty title="Aucune alerte ignorée">Une alerte ignorée disparaît d&apos;elle-même quand la situation est réglée.</Empty>
        )}
      </div>
    </>
  );
}
