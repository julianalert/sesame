import { formatCount, formatDate, formatDay, formatShare, t } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { quizSteps } from "@/lib/quiz";
import type { AudienceData, LeadStatus } from "@/lib/types";
import { Columns, Icon, Kpi, Pill, cssVars } from "./ui";

type FunnelRow = { label: string; count: number; lost?: number; flag?: string };

/**
 * A funnel as a table: one row per stage, a bar for its size against the
 * first row, and the figures beside it. Being a table, it needs no separate
 * accessible version.
 */
function FunnelTable({ rows, head, color }: { rows: FunnelRow[]; head: { step: string; count: string; share: string; lost?: string }; color: string }) {
  const top = rows[0]?.count ?? 0;
  return (
    <div className="ftbl-wrap">
      <table className="ftbl" style={{ minWidth: 560, ...cssVars({ "--pc": color }) }}>
        <thead>
          <tr>
            <th scope="col">{head.step}</th>
            <th aria-hidden className="bar" />
            <th scope="col" className="num">{head.count}</th>
            <th scope="col" className="num">{head.share}</th>
            {head.lost ? <th scope="col" className="num">{head.lost}</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">
                {row.label} {row.flag ? <Pill color="var(--serious)">{row.flag}</Pill> : null}
              </th>
              <td aria-hidden className="bar">
                <i style={{ width: top && row.count ? `${(row.count / top) * 100}%` : 0, minWidth: row.count ? undefined : 0 }} />
              </td>
              <td className="num">
                <b>{formatCount(row.count)}</b>
              </td>
              <td className="num muted">{formatShare(row.count, top)}</td>
              {head.lost ? <td className="num muted">{row.lost === undefined ? "" : `${formatCount(row.lost)} (${formatShare(row.lost, row.count)})`}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: Array<[string, ...number[]]> }) {
  return (
    <div className="ftbl-wrap">
      <table className="ftbl">
        <thead>
          <tr>
            {head.map((cell, i) => (
              <th key={cell} scope="col" className={i ? "num" : undefined}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row" style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {label}
              </th>
              {values.map((value, i) => (
                <td key={i} className="num">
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

function Card({ icon, color, title, children }: { icon: string; color: string; title: string; children: React.ReactNode }) {
  return (
    <section className="card pad" style={cssVars({ "--pc": color })}>
      <h2 className="h2">
        <Icon name={icon} /> {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * The audience page, from numbers already counted by the database.
 * `days` lists every day of the period, so a day without a visit still shows.
 */
export function AudienceReport({ data, days }: { data: AudienceData; days: string[] }) {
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
    <>
      <p className="fig-note">
        {data.since ? t(a.since, { date: formatDate(data.since) }) : a.noData} {a.howCounted}
      </p>
      <div className="kpis" style={{ marginTop: 14 }}>
        <Kpi icon="user" color="var(--c1)" label={a.visitors} value={formatCount(data.visitors)} detail={`${formatCount(data.pageviews)} pages vues`} />
        <Kpi icon="edit" color="var(--c4)" label={a.forms} value={formatCount(forms)} detail={`${formatShare(forms, data.visitors)} des visiteurs`} />
        <Kpi icon="inbox" color="var(--c2)" label={a.leads} value={formatCount(sent)} detail={`${formatShare(sent, forms)} des formulaires ouverts`} />
        <Kpi icon="chart" color="var(--c3)" label={a.conversion} value={formatShare(sent, data.visitors)} detail="des visiteurs envoient une demande" />
      </div>

      <div className="stack">
        <Card icon="filter" color="var(--c4)" title={a.funnel.title}>
          <p className="fig-note" style={{ marginTop: 0, marginBottom: 10 }}>
            {t(a.funnel.summary, {
              visitors: formatCount(data.visitors),
              forms: formatCount(forms),
              formShare: formatShare(forms, data.visitors),
              sent: formatCount(sent),
              sentShare: formatShare(sent, data.visitors),
            })}
          </p>
          <FunnelTable rows={funnel} color="var(--c4)" head={{ step: a.funnel.step, count: a.funnel.count, share: a.funnel.share, lost: a.funnel.lost }} />
          <p className="fig-note">{a.funnel.note}</p>
        </Card>

        <Card icon="inbox" color="var(--c2)" title={a.pipeline.title}>
          <p className="fig-note" style={{ marginTop: 0, marginBottom: 10 }}>
            {a.pipeline.lead}
          </p>
          <FunnelTable rows={pipeline} color="var(--c2)" head={{ step: a.pipeline.step, count: a.pipeline.count, share: a.pipeline.share }} />
          <p className="fig-note">{t(a.pipeline.aside, { new: status("new"), waitlist: status("waitlist"), lost: status("lost") })}</p>
        </Card>

        <Card icon="chart" color="var(--c1)" title={a.daily.visitors}>
          <Columns points={daily.map((d) => ({ label: formatDay(d.day), value: d.visitors }))} color="var(--c1)" from={formatDay(days[0])} to={formatDay(days[days.length - 1])} />
          <h3 className="h2" style={{ marginTop: 18 }}>
            {a.daily.leads}
          </h3>
          <div style={{ height: 76, overflow: "hidden" }}>
            <div style={{ height: 132, transform: "scaleY(.5)", transformOrigin: "top" }}>
              <Columns points={daily.map((d) => ({ label: formatDay(d.day), value: d.leads }))} color="var(--c2)" />
            </div>
          </div>
          <details className="rules">
            <summary>{a.daily.table}</summary>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              <SimpleTable head={[a.daily.day, a.visitors, a.leads]} rows={daily.toReversed().map((d) => [formatDay(d.day), d.visitors, d.leads])} />
            </div>
          </details>
        </Card>

        <div className="grid2">
          <Card icon="doc" color="var(--c7)" title={a.pages.title}>
            {data.pages.length ? <SimpleTable head={[a.pages.page, a.visitors, a.pages.views]} rows={data.pages.map((p) => [p.path, p.visitors, p.views])} /> : <p className="empty-t">Rien pour l&apos;instant.</p>}
          </Card>
          <Card icon="globe" color="var(--c5)" title={a.sources.title}>
            {data.sources.length ? (
              <SimpleTable head={[a.sources.source, a.visitors, a.sources.forms, a.sources.leads]} rows={data.sources.map((s) => [s.source || a.sources.direct, s.visitors, s.forms, s.leads])} />
            ) : (
              <p className="empty-t">Rien pour l&apos;instant.</p>
            )}
            {mobile + desktop > 0 ? (
              <p className="fig-note">{t(a.sources.devices, { mobile: formatShare(mobile, mobile + desktop), desktop: formatShare(desktop, mobile + desktop) })}</p>
            ) : null}
          </Card>
        </div>
      </div>
    </>
  );
}
