import { routes } from "@/lib/site";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, UserRound } from "lucide-react";
import { PreferencesForm, RequestForm } from "@/components/account/forms";
import { ReportTimeline, reportsPath } from "@/components/account/reports";
import { NoRecord, type PendingLead } from "@/components/account/no-record";
import { buttonClass } from "@/components/ui/button";
import { Badge, Card, Eyebrow, Notice, type BadgeTone } from "@/components/ui/primitives";
import { formatDate, formatDateTime, formatDuration, formatPrice, monthStartIso, t } from "@/i18n/format";
import { dict, type Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/auth";
import { isDemo } from "@/lib/crm/demo";
import { getStore } from "@/lib/crm/store";
import { createClient } from "@/lib/supabase/server";
import type { AccountRecord, ClientReport, EncounterStatus, Page, PlanStatus } from "@/lib/types";

const planTone: Record<PlanStatus, BadgeTone> = { active: "success", paused: "warning", cancelled: "neutral" };
const encounterTone: Record<EncounterStatus, BadgeTone> = {
  scheduled: "primary",
  completed: "success",
  cancelled_client: "neutral",
  cancelled_team: "warning",
};

type Encounter = NonNullable<AccountRecord["encounters"]>[number];

/** Splits encounters around the current moment and counts this month's credits. */
function summarize(encounters: Encounter[]) {
  const now = Date.now();
  const monthStart = new Date(monthStartIso()).getTime();
  const upcoming = encounters
    .filter((e) => e.status === "scheduled" && new Date(e.starts_at).getTime() >= now)
    .reverse();
  const past = encounters.filter((e) => !upcoming.includes(e));
  const used = encounters.filter(
    (e) =>
      (e.status === "scheduled" || e.status === "completed") && new Date(e.starts_at).getTime() >= monthStart,
  ).length;
  return { upcoming, past, next: upcoming[0] as Encounter | undefined, used };
}

function EncounterItem({ e, dict }: { e: Encounter; dict: Dictionary }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-4">
      <div>
        <p className="text-lg font-semibold text-navy">{formatDateTime(e.starts_at)}</p>
        <p className="text-base text-muted-foreground">
          {[e.activity, e.companion_name && t(dict.account.with, { name: e.companion_name }), e.meeting_place]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Badge tone={encounterTone[e.status]} className="text-sm">
        {dict.account.encounterStatus[e.status]}
      </Badge>
    </li>
  );
}

/** The latest reports shown on the page; the rest is on the page of all reports. */
const LATEST = 3;

function ClientRecord({
  record,
  reports,
  dict,
}: {
  record: AccountRecord;
  /** `null`: not shared with who pays. `undefined`: the database has no reports yet (migration not run). */
  reports: Page<ClientReport> | null | undefined;
  dict: Dictionary;
}) {
  const a = dict.account;
  const mine = record.relation === "beneficiary";
  const encounters = record.encounters;
  const { upcoming, past, next, used } = summarize(encounters ?? []);
  const regular = record.plan === "subscription";

  return (
    <section className="space-y-6">
      <Eyebrow>{mine ? a.relation.beneficiary : t(a.relation.payer, { name: record.full_name })}</Eyebrow>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base text-muted-foreground">{a.plan}</p>
              <p className="text-2xl font-semibold text-navy">{a.planNames[record.plan]}</p>
            </div>
            {record.plan !== "none" && (
              <Badge tone={planTone[record.plan_status]} className="text-sm">
                {a.planStatus[record.plan_status]}
              </Badge>
            )}
          </div>
          <dl className="mt-5 space-y-3 text-base">
            {regular && record.frequency && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{a.frequency}</dt>
                <dd className="text-right font-semibold text-navy">{dict.quiz.rhythm.options[record.frequency]}</dd>
              </div>
            )}
            {regular && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{a.duration}</dt>
                <dd className="font-semibold text-navy">{formatDuration(record.encounter_minutes)}</dd>
              </div>
            )}
            {regular && record.monthly_price !== null && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{a.price}</dt>
                <dd className="font-semibold text-navy">{formatPrice(record.monthly_price)}</dd>
              </div>
            )}
            {encounters && regular && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{a.credits}</dt>
                <dd className="font-semibold text-navy">{used}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{a.companion}</dt>
              <dd className="text-right font-semibold text-navy">
                {record.companion?.full_name ?? a.companionPending}
              </dd>
            </div>
          </dl>
          {record.companion?.bio && (
            <p className="mt-4 flex gap-2.5 border-t border-border pt-4 text-base text-muted-foreground">
              <UserRound className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
              {record.companion.bio}
            </p>
          )}
        </Card>

        <Card className="p-6">
          <p className="text-base text-muted-foreground">{a.next}</p>
          {!encounters ? (
            <p className="mt-2 text-lg text-navy">{t(a.notShared, { name: record.full_name })}</p>
          ) : next ? (
            <>
              <p className="mt-1 flex items-start gap-2.5 text-2xl font-semibold leading-snug text-navy">
                <CalendarDays className="mt-1.5 size-5 shrink-0 text-primary" aria-hidden />
                <span>{formatDateTime(next.starts_at)}</span>
              </p>
              <p className="mt-3 text-lg text-navy">
                {[next.activity, next.companion_name && t(a.with, { name: next.companion_name })]
                  .filter(Boolean)
                  .join(" ")}
              </p>
              {next.meeting_place && (
                <p className="mt-1 flex items-center gap-2 text-base text-muted-foreground">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {next.meeting_place}
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-lg text-navy">{a.noNext}</p>
          )}
        </Card>
      </div>

      {encounters && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-navy">{a.upcoming}</h2>
            {upcoming.length ? (
              <ul className="mt-2 divide-y divide-border">
                {upcoming.map((e) => (
                  <EncounterItem key={e.id} e={e} dict={dict} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-base text-muted-foreground">{a.noNext}</p>
            )}
          </Card>
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-navy">{a.past}</h2>
            {past.length ? (
              <ul className="mt-2 divide-y divide-border">
                {past.slice(0, 8).map((e) => (
                  <EncounterItem key={e.id} e={e} dict={dict} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-base text-muted-foreground">{a.noPast}</p>
            )}
          </Card>
        </div>
      )}

      {reports !== undefined && (
        <Card className="p-6" id={`rapports-${record.id}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-xl font-semibold text-navy">{a.reports.title}</h2>
            {reports && reports.total > 0 && (
              <p className="text-base text-muted-foreground">
                {t(reports.total === 1 ? a.reports.count.one : a.reports.count.many, { count: reports.total })}
              </p>
            )}
          </div>
          {!reports ? (
            <p className="mt-3 text-base text-muted-foreground">{t(a.reports.notShared, { name: record.full_name })}</p>
          ) : reports.items.length ? (
            <>
              <p className="mb-6 mt-1 text-base text-muted-foreground">{a.reports.lead}</p>
              <ReportTimeline reports={reports.items} copy={a.reports} />
              {reports.total > reports.items.length && (
                <Link
                  href={reportsPath(record.id)}
                  className="mt-6 inline-flex items-center gap-2 border-t border-border pt-5 text-base font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {t(a.reports.all, { count: reports.total })}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </>
          ) : (
            <p className="mt-3 text-base text-muted-foreground">{a.reports.empty}</p>
          )}
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-navy">{a.request.title}</h2>
          <p className="mb-5 mt-1 text-base text-muted-foreground">{a.request.lead}</p>
          <RequestForm clientId={record.id} copy={a.request} genericError={dict.common.genericError} />
          {record.requests.length > 0 && (
            <div className="mt-7 border-t border-border pt-5">
              <h3 className="text-lg font-semibold text-navy">{a.request.list}</h3>
              <ul className="mt-2 divide-y divide-border">
                {record.requests.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-4 py-3">
                    <div>
                      <p className="font-semibold text-navy">{a.request.kinds[r.kind]}</p>
                      <p className="text-base text-muted-foreground">
                        {[formatDate(r.created_at), r.preferred_time, r.message].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Badge tone={r.status === "open" ? "warning" : "success"}>{a.request.status[r.status]}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {mine && record.details && (
          <Card className="p-6">
            <h2 className="mb-5 text-xl font-semibold text-navy">{a.prefs.title}</h2>
            <PreferencesForm
              clientId={record.id}
              details={record.details}
              shareWithPayer={record.share_with_payer}
              shareReports={record.share_reports_with_payer}
              copy={a.prefs}
              genericError={dict.common.genericError}
            />
          </Card>
        )}
      </div>
    </section>
  );
}

export default async function AccountPage() {
  const user = await requireUser();
  const store = await getStore();
  const { records, failed: error } = await store.myAccount();
  const firstName = records.find((r) => r.relation === "beneficiary")?.full_name.split(/\s+/)[0];

  // Reports are read by the person visited, and by who pays once that person agrees.
  const reports = await Promise.all(
    records.map((r) =>
      r.relation === "beneficiary" || r.share_reports_with_payer
        ? store.myReports(r.id, LATEST, 0)
        : r.share_reports_with_payer === undefined
          ? undefined
          : null,
    ),
  );

  // Nothing to show yet: did this person already send a request with this e-mail?
  let lead: PendingLead | null = null;
  if (!error && records.length === 0 && !isDemo) {
    const supabase = await createClient();
    const pending = await supabase.rpc("ladoalado_my_lead");
    if (pending.error) console.error("ladoalado_my_lead failed:", pending.error.message);
    lead = (pending.data as PendingLead | null) ?? null;
  }

  // Team members land here when they sign in on the public site: their space is elsewhere.
  const helper = user.role === "staff" || isDemo ? null : await store.whoami();
  const teamLink = user.role === "staff" ? dict.account.staffLink : helper?.companion_id ? dict.account.teamLink : null;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold text-navy sm:text-4xl">
          {firstName ? t(dict.account.greeting, { name: firstName }) : dict.account.greetingPlain}
        </h1>
        {teamLink && (
          // A plain link: the admin space is on another address (see `src/proxy.ts`).
          <a href={routes.admin} className={buttonClass({ variant: "outline" })}>
            {teamLink}
          </a>
        )}
      </div>

      {error && (
        <Notice tone="danger" role="alert">
          {dict.common.genericError}
        </Notice>
      )}

      {!error && records.length === 0 && <NoRecord email={user.email} lead={lead} dict={dict} />}

      {records.map((record, i) => (
        <ClientRecord key={record.id} record={record} reports={reports[i]} dict={dict} />
      ))}
    </div>
  );
}
