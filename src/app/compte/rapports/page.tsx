import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ReportPager, ReportTimeline } from "@/components/account/reports";
import { Card } from "@/components/ui/primitives";
import { t } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/crm/store";
import { routes } from "@/lib/site";

export const metadata: Metadata = { title: dict.account.reports.pageTitle, robots: { index: false } };

const PER_PAGE = 10;

/**
 * Every report of one record, ten per page, newest first. The database
 * decides who may read them: the person visited, or who pays once that person
 * agreed. Anyone else gets an empty list.
 */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ dossier?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const store = await getStore();
  const { records } = await store.myAccount();
  // Without `dossier`: the first record (most people have one).
  const record = sp.dossier ? records.find((r) => r.id === sp.dossier) : records[0];
  if (!record) notFound();

  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const reports = await store.myReports(record.id, PER_PAGE, (page - 1) * PER_PAGE);
  const pages = Math.max(1, Math.ceil(reports.total / PER_PAGE));
  // A page past the end (an old link, a deleted report).
  if (page > pages) notFound();
  const a = dict.account.reports;
  const mine = record.relation === "beneficiary";

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={routes.account} className="inline-flex items-center gap-1.5 text-base font-semibold text-primary underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        {a.back}
      </Link>
      <h1 className="mt-4 text-3xl font-semibold text-navy sm:text-4xl">{mine ? a.title : t(a.pageTitleFor, { name: record.full_name })}</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {reports.total > 0 ? `${t(reports.total === 1 ? a.count.one : a.count.many, { count: reports.total })}. ${a.lead}` : a.lead}
      </p>

      <Card className="mt-8 p-6 sm:p-8">
        {reports.items.length ? (
          <>
            <ReportTimeline reports={reports.items} copy={a} />
            <ReportPager clientId={record.id} page={page} pages={pages} copy={a} />
          </>
        ) : (
          <p className="text-base text-muted-foreground">{!mine && !record.share_reports_with_payer ? t(a.notShared, { name: record.full_name }) : a.empty}</p>
        )}
      </Card>
    </div>
  );
}
