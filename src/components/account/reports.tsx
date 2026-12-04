import Link from "next/link";
import { ArrowLeft, ArrowRight, ClipboardList } from "lucide-react";
import { serviceName } from "@/content/services";
import { formatDuration, formatLongDay, t } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/site";
import type { ClientReport } from "@/lib/types";

/** Address of the page that lists every report of a record. */
export const reportsPath = (clientId: string, page = 1) =>
  `${routes.account}/rapports?dossier=${clientId}${page > 1 ? `&page=${page}` : ""}`;

/**
 * The reports of the home helper, newest first, on a line that runs down the
 * dates. What the client reads: what was done, by whom, and how long.
 */
export function ReportTimeline({ reports, copy }: { reports: ClientReport[]; copy: Dictionary["account"]["reports"] }) {
  return (
    <ol className="relative">
      {reports.map((report, i) => (
        <li key={report.id} className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 pb-8 last:pb-0">
          {/* The line stops at the last report. */}
          {i < reports.length - 1 && <span aria-hidden className="absolute bottom-0 left-[1.0625rem] top-10 w-0.5 rounded bg-border" />}
          <span aria-hidden className="mt-0.5 grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
            <ClipboardList className="size-[1.1rem]" />
          </span>
          <article className="min-w-0">
            <h3 className="text-lg font-semibold leading-snug text-navy">{formatLongDay(report.visit_date)}</h3>
            <p className="text-base text-muted-foreground">
              {[
                report.companion_name && t(copy.by, { name: report.companion_name }),
                report.duration_minutes && t(copy.onSite, { duration: formatDuration(report.duration_minutes) }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="mt-3 whitespace-pre-line break-words text-[17px] leading-relaxed text-navy">{report.summary}</p>
            {report.services.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {report.services.map((slug) => (
                  <li key={slug} className="rounded-full bg-muted px-3 py-1 text-sm font-medium text-navy">
                    {serviceName(slug)}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </li>
      ))}
    </ol>
  );
}

/** Newer / older, with the page in the middle. Nothing when everything fits on one page. */
export function ReportPager({
  clientId,
  page,
  pages,
  copy,
}: {
  clientId: string;
  page: number;
  pages: number;
  copy: Dictionary["account"]["reports"];
}) {
  if (pages <= 1) return null;
  const link = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-base font-semibold text-navy transition-colors hover:border-primary hover:text-primary";
  const off = "pointer-events-none opacity-40";
  return (
    <nav aria-label={copy.pagerLabel} className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
      <Link href={reportsPath(clientId, page - 1)} rel="prev" aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined} className={cn(link, page <= 1 && off)}>
        <ArrowLeft className="size-4" aria-hidden />
        {copy.previous}
      </Link>
      <p className="text-base text-muted-foreground" aria-current="page">
        {t(copy.page, { page, pages })}
      </p>
      <Link href={reportsPath(clientId, page + 1)} rel="next" aria-disabled={page >= pages} tabIndex={page >= pages ? -1 : undefined} className={cn(link, page >= pages && off)}>
        {copy.next}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </nav>
  );
}
