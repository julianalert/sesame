import type { Metadata } from "next";
import { AlertList } from "@/components/crm/alerts";
import { Topbar } from "@/components/crm/chrome";
import { Icon, PageHeadFor, plural } from "@/components/crm/ui";
import { alertRules, computeAlerts, openAlerts, severities } from "@/lib/crm/alerts";
import { crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { alertView } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Alertes" };

export default async function AlertsPage() {
  await requireCrmStaff();
  const core = await (await getStore()).core();
  const alerts = computeAlerts(core);
  const open = openAlerts(alerts);
  return (
    <>
      <Topbar title="Alertes" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor
            href={crm.alerts}
            desc={`${plural(open.length, "alerte ouverte", "alertes ouvertes")} · ${plural(open.filter((a) => a.sev === "crit").length, "urgente", "urgentes")}`}
          />
          <div className="callout blue">
            <Icon name="info" />
            <div className="muted">
              <p>
                Les alertes se calculent toutes seules à partir des fiches, à chaque affichage : une alerte apparaît quand une situation demande votre attention et disparaît dès qu&apos;elle est réglée. Vous
                pouvez ignorer celles qui ne vous concernent pas.
              </p>
              <details className="rules">
                <summary>Voir les règles</summary>
                <ul>
                  {Object.entries(alertRules).map(([rule, r]) => (
                    <li key={rule}>
                      <span className={`sv ${r.sev}`} aria-hidden /> {r.label}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
          <AlertList alerts={alerts.map(alertView)} severities={severities} />
        </div>
      </div>
    </>
  );
}
