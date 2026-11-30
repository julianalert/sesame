import { Empty, Panel, Stat } from "@/components/admin/ui";
import { Badge } from "@/components/ui/primitives";
import { formatCount, formatDate, formatDay, formatShare, t } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/cn";
import { quizSteps } from "@/lib/quiz";
import type { LeadStatus } from "@/lib/types";

/** Shape returned by the `ladoalado_audience()` database function. */
export type AudienceData = {
  /** First event ever recorded, or null before the first visit. */
  since: string | null;
  visitors: number;
  pageviews: number;
  /** Visitors who went at least this far: the eight questions, then the sent form. */
  depths: number[];
  days: Array<{ day: string; visitors: number; leads: number }>;
  pages: Array<{ path: string; visitors: number; views: number }>;
  sources: Array<{ source: string; visitors: number; forms: number; leads: number }>;
  devices: Partial<Record<"mobile" | "desktop", number>>;
  leads: Partial<Record<LeadStatus, number>>;
};

type FunnelRow = { label: string; count: number; lost?: number; flag?: string };

const th = "px-3 py-2 text-[13px] font-semibold uppercase tracking-wide text-muted-foreground";
const num = "whitespace-nowrap px-3 py-2.5 text-right tabular-nums";

/**
 * A funnel as a table: one row per stage, a bar for its size against the first
 * row, and the figures beside it. Being a table, it needs no separate
 * accessible version.
 */
function FunnelTable({
  rows,
  head,
}: {
  rows: FunnelRow[];
  head: { step: string; count: string; share: string; lost?: string };
}) {
  const top = rows[0]?.count ?? 0;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={cn(th, "pl-0")}>
              {head.step}
            </th>
            <th aria-hidden className="w-[34%]" />
            <th scope="col" className={cn(th, "text-right")}>
              {head.count}
            </th>
            <th scope="col" className={cn(th, "text-right")}>
              {head.share}
            </th>
            {head.lost && (
              <th scope="col" className={cn(th, "pr-0 text-right")}>
                {head.lost}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="py-2.5 pr-3 font-medium text-navy">
                {row.label}
                {row.flag && (
                  <Badge tone="warning" className="ml-2 align-middle">
                    {row.flag}
                  </Badge>
                )}
              </th>
              <td aria-hidden className="px-3 py-2.5">
                {/* Square at the baseline, rounded at the data end. */}
                <div
                  className="h-3 rounded-r bg-primary"
                  style={{ width: top && row.count ? `max(2px, ${(row.count / top) * 100}%)` : 0 }}
                />
              </td>
              <td className={cn(num, "font-semibold text-navy")}>{formatCount(row.count)}</td>
              <td className={cn(num, "text-muted-foreground")}>{formatShare(row.count, top)}</td>
              {head.lost && (
                <td className={cn(num, "pr-0 text-muted-foreground")}>
                  {row.lost === undefined
                    ? ""
                    : `${formatCount(row.lost)} (${formatShare(row.lost, row.count)})`}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Rounds up to a tidy axis maximum: 5, 10, 20, 50, 100… */
function niceMax(value: number) {
  if (value <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((m) => m * magnitude).find((m) => m >= value)!;
}

/** One column per day. Hovering a day shows its figure; the table below the charts lists them all. */
function DailyColumns({
  title,
  points,
  height,
}: {
  title: string;
  points: Array<{ day: string; value: number }>;
  height: number;
}) {
  const max = niceMax(Math.max(...points.map((p) => p.value), 0));
  const last = points.length - 1;
  const ticks = [...new Set([0, Math.floor(last / 2), last])];
  return (
    <figure>
      <figcaption className="mb-2 text-[15px] font-semibold text-navy">{title}</figcaption>
      <div className="flex gap-2">
        <div
          aria-hidden
          className="flex w-8 shrink-0 flex-col justify-between text-right text-[12px] tabular-nums leading-none text-muted-foreground"
          style={{ height }}
        >
          <span>{formatCount(max)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="img"
            aria-label={title}
            className={cn(
              "flex items-end border-b border-t border-border",
              points.length > 45 ? "gap-px" : "gap-0.5",
            )}
            style={{ height }}
          >
            {points.map((point, i) => (
              <div key={point.day} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                <div
                  className="w-full max-w-6 rounded-t bg-primary group-hover:bg-primary-hover"
                  style={{ height: point.value ? `max(2px, ${(point.value / max) * 100}%)` : 0 }}
                />
                <div
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-navy px-2.5 py-1.5 text-[13px] text-white shadow-card group-hover:block",
                    i < points.length / 3 ? "left-0" : i > (points.length * 2) / 3 ? "right-0" : "",
                  )}
                >
                  <span className="font-semibold">{formatCount(point.value)}</span>
                  <span className="text-white/75"> · {formatDay(point.day)}</span>
                </div>
              </div>
            ))}
          </div>
          <div aria-hidden className="mt-1.5 flex justify-between text-[12px] text-muted-foreground">
            {ticks.map((i) => (
              <span key={i}>{formatDay(points[i].day)}</span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: Array<[string, ...number[]]> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr className="border-b border-border">
            {head.map((cell, i) => (
              <th key={cell} scope="col" className={cn(th, i === 0 ? "pl-0" : "text-right", i === head.length - 1 && "pr-0")}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row" className="max-w-[18rem] truncate py-2.5 pr-3 font-medium text-navy">
                {label}
              </th>
              {values.map((value, i) => (
                <td key={i} className={cn(num, i === values.length - 1 && "pr-0")}>
                  {formatCount(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The audience page, from numbers already counted by the database.
 * `days` lists every day of the period, so a day without a visit still shows.
 */
export function AudienceReport({ data, days, dict }: { data: AudienceData; days: string[]; dict: Dictionary }) {
  const a = dict.admin.audience;
  const depths = quizSteps.map((_, i) => data.depths[i] ?? 0);
  const forms = depths[0];
  const sent = data.depths[quizSteps.length] ?? 0;

  // Where people stop inside the form. The largest loss is the step to work on.
  const stops = depths.map((count, i) => count - (depths[i + 1] ?? sent));
  const worst = Math.max(...stops);
  // Bars are sized against the opened forms: against every visitor, they would all be slivers.
  const funnel: FunnelRow[] = [
    ...quizSteps.map((step, i) => ({
      label: t(a.funnel.question, { n: i + 1, label: a.funnel.steps[step] }),
      count: depths[i],
      lost: stops[i],
      flag: worst > 0 && stops[i] === worst ? a.funnel.biggest : undefined,
    })),
    { label: a.funnel.sent, count: sent },
  ];

  const status = (key: LeadStatus) => data.leads[key] ?? 0;
  const subscribed = status("subscribed");
  const met = subscribed + status("discovery_done");
  const booked = met + status("discovery_booked");
  const contacted = booked + status("contacted");
  const received = contacted + status("new") + status("waitlist") + status("lost");
  const pipeline: FunnelRow[] = [
    { label: a.pipeline.received, count: received },
    { label: a.pipeline.contacted, count: contacted },
    { label: a.pipeline.booked, count: booked },
    { label: a.pipeline.met, count: met },
    { label: a.pipeline.subscribed, count: subscribed },
  ];

  const byDay = new Map(data.days.map((d) => [d.day, d]));
  const daily = days.map((day) => ({ day, visitors: byDay.get(day)?.visitors ?? 0, leads: byDay.get(day)?.leads ?? 0 }));
  const mobile = data.devices.mobile ?? 0;
  const desktop = data.devices.desktop ?? 0;

  return (
    <div className="space-y-6">
      <p className="text-[15px] text-muted-foreground">
        {data.since ? t(a.since, { date: formatDate(data.since) }) : a.noData} {a.howCounted}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label={a.visitors} value={formatCount(data.visitors)} />
        <Stat label={a.pageviews} value={formatCount(data.pageviews)} />
        <Stat label={a.forms} value={formatCount(forms)} />
        <Stat label={a.leads} value={formatCount(sent)} />
        <Stat label={a.conversion} value={formatShare(sent, data.visitors)} />
      </div>

      <Panel title={a.funnel.title}>
        <p className="-mt-2 mb-4 text-[15px] text-navy">
          {t(a.funnel.summary, {
            visitors: formatCount(data.visitors),
            forms: formatCount(forms),
            formShare: formatShare(forms, data.visitors),
            sent: formatCount(sent),
            sentShare: formatShare(sent, data.visitors),
          })}
        </p>
        <FunnelTable
          rows={funnel}
          head={{ step: a.funnel.step, count: a.funnel.count, share: a.funnel.share, lost: a.funnel.lost }}
        />
        <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">{a.funnel.note}</p>
      </Panel>

      <Panel title={a.pipeline.title}>
        <p className="-mt-2 mb-4 text-[15px] text-muted-foreground">{a.pipeline.lead}</p>
        <FunnelTable
          rows={pipeline}
          head={{ step: a.pipeline.step, count: a.pipeline.count, share: a.pipeline.share }}
        />
        <p className="mt-4 text-[14px] text-muted-foreground">
          {t(a.pipeline.aside, { new: status("new"), waitlist: status("waitlist"), lost: status("lost") })}
        </p>
      </Panel>

      <Panel title={a.daily.title}>
        <div className="space-y-7">
          <DailyColumns
            title={a.daily.visitors}
            height={160}
            points={daily.map((d) => ({ day: d.day, value: d.visitors }))}
          />
          <DailyColumns
            title={a.daily.leads}
            height={72}
            points={daily.map((d) => ({ day: d.day, value: d.leads }))}
          />
        </div>
        <details className="mt-5 border-t border-border pt-4">
          <summary className="cursor-pointer text-[15px] font-semibold text-primary">{a.daily.table}</summary>
          <div className="mt-3 max-h-80 overflow-y-auto">
            <SimpleTable
              head={[a.daily.day, a.visitors, a.leads]}
              rows={daily.toReversed().map((d) => [formatDay(d.day), d.visitors, d.leads])}
            />
          </div>
        </details>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={a.pages.title}>
          {data.pages.length ? (
            <SimpleTable
              head={[a.pages.page, a.visitors, a.pages.views]}
              rows={data.pages.map((p) => [p.path, p.visitors, p.views])}
            />
          ) : (
            <Empty>{dict.admin.common.empty}</Empty>
          )}
        </Panel>

        <Panel title={a.sources.title}>
          {data.sources.length ? (
            <SimpleTable
              head={[a.sources.source, a.visitors, a.sources.forms, a.sources.leads]}
              rows={data.sources.map((s) => [s.source || a.sources.direct, s.visitors, s.forms, s.leads])}
            />
          ) : (
            <Empty>{dict.admin.common.empty}</Empty>
          )}
          {mobile + desktop > 0 && (
            <p className="mt-4 text-[14px] text-muted-foreground">
              {t(a.sources.devices, {
                mobile: formatShare(mobile, mobile + desktop),
                desktop: formatShare(desktop, mobile + desktop),
              })}
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
