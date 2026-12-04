import type { Metadata } from "next";
import Link from "next/link";
import { Topbar } from "@/components/crm/chrome";
import { PlanVisitButton } from "@/components/crm/forms";
import { VisitRow } from "@/components/crm/visits";
import { Empty, PageHeadFor, plural } from "@/components/crm/ui";
import { addDays, dayOf, formatDuration, formatLongDay, formatRelativeDay, nowMs, todayIso } from "@/i18n/format";
import { encounterStatusOptions } from "@/lib/crm/labels";
import { crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { helperOptions, visitChoices, visitView } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Planning" };

const VIEWS = [
  { key: "a-venir", label: "À venir" },
  { key: "a-cloturer", label: "À clôturer" },
  { key: "passees", label: "Passées" },
] as const;
type View = (typeof VIEWS)[number]["key"];

export default async function PlanningPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCrmStaff();
  const sp = await searchParams;
  const view: View = VIEWS.find((v) => v.key === sp.vue)?.key ?? "a-venir";
  const helper = typeof sp.intervenant === "string" ? sp.intervenant : "";

  const core = await (await getStore()).core();
  const now = nowMs();
  const today = todayIso();
  const helpers = helperOptions(core);
  const reported = new Set(core.reports.map((r) => r.encounter_id));

  const mine = core.encounters.filter((e) => !helper || (helper === "aucun" ? !e.companion_id : e.companion_id === helper));
  const end = (e: (typeof mine)[number]) => new Date(e.starts_at).getTime() + e.duration_minutes * 60_000;
  // To close: over, still "scheduled", or done without a report.
  const toClose = mine
    .filter((e) => end(e) < now && (e.status === "scheduled" || (e.status === "completed" && !reported.has(e.id))))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const upcoming = mine.filter((e) => dayOf(e.starts_at) >= today && dayOf(e.starts_at) <= addDays(today, 28)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = mine.filter((e) => dayOf(e.starts_at) < today).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const shown = view === "a-venir" ? upcoming : view === "a-cloturer" ? toClose : past;
  const days = [...new Set(shown.map((e) => dayOf(e.starts_at)))];
  const counts: Record<View, number> = { "a-venir": upcoming.length, "a-cloturer": toClose.length, passees: past.length };

  const href = (next: { vue?: string; intervenant?: string }) => {
    const query = new URLSearchParams();
    const v = next.vue ?? view;
    const h = next.intervenant ?? helper;
    if (v !== "a-venir") query.set("vue", v);
    if (h) query.set("intervenant", h);
    const text = query.toString();
    return text ? `${crm.planning}?${text}` : crm.planning;
  };
  const live = upcoming.filter((e) => e.status === "scheduled" || e.status === "completed");

  return (
    <>
      <Topbar title="Planning" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor
            href={crm.planning}
            desc={`${plural(live.length, "intervention", "interventions")} sur 4 semaines · ${formatDuration(live.reduce((sum, e) => sum + e.duration_minutes, 0))}`}
          >
            <PlanVisitButton choices={visitChoices(core)} />
          </PageHeadFor>
          <div className="viewbar">
            <div className="vtabs" role="group" aria-label="Vue">
              {VIEWS.map((v) => (
                <Link key={v.key} className={"vtab" + (view === v.key ? " on" : "")} href={href({ vue: v.key })} aria-current={view === v.key ? "page" : undefined}>
                  {v.label} <span className="n">{counts[v.key]}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="filters">
            <Link className={"fpill" + (helper ? "" : " on")} href={href({ intervenant: "" })}>
              Toute l&apos;équipe
            </Link>
            {helpers.map((h) => (
              <Link key={h.value} className={"fpill" + (helper === h.value ? " on" : "")} href={href({ intervenant: h.value })}>
                {h.label}
              </Link>
            ))}
            <Link className={"fpill" + (helper === "aucun" ? " on" : "")} href={href({ intervenant: "aucun" })}>
              Sans intervenant
            </Link>
          </div>

          {days.length ? (
            days.map((day) => {
              const list = shown.filter((e) => dayOf(e.starts_at) === day);
              return (
                <section key={day}>
                  <h2 className={"day-h" + (day === today ? " is-today" : "")}>
                    {formatLongDay(day)}
                    <span className="cnt">
                      {formatRelativeDay(day, today)} · {plural(list.length, "intervention", "interventions")}
                    </span>
                  </h2>
                  <div className="vlist">
                    {list.map((e) => (
                      <VisitRow key={e.id} visit={visitView(e, core, now)} helpers={helpers} statuses={encounterStatusOptions} />
                    ))}
                  </div>
                </section>
              );
            })
          ) : view === "a-cloturer" ? (
            <Empty title="Rien à clôturer">Chaque intervention passée est réalisée ou annulée, et a son rapport.</Empty>
          ) : view === "a-venir" ? (
            <Empty title="Aucune intervention à venir">Planifiez-en une avec le bouton « Planifier ».</Empty>
          ) : (
            <Empty title="Aucune intervention passée">L&apos;historique couvre les 60 derniers jours ; le reste se lit dans la fiche de chaque client.</Empty>
          )}
        </div>
      </div>
    </>
  );
}
