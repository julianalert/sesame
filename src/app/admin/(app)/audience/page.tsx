import type { Metadata } from "next";
import Link from "next/link";
import { AudienceReport } from "@/components/crm/audience";
import { Topbar } from "@/components/crm/chrome";
import { Icon, PageHeadFor } from "@/components/crm/ui";
import { addDays, localToIso, todayIso } from "@/i18n/format";
import { crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";

export const metadata: Metadata = { title: "Audience" };

const RANGES = [7, 30, 90] as const;

export default async function AudiencePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireCrmStaff();
  const { jours } = await searchParams;
  const range = RANGES.find((r) => String(r) === jours) ?? 30;
  const today = todayIso();
  // Every day of the period, oldest first, so a day without a visit still shows.
  const days = Array.from({ length: range }, (_, i) => addDays(today, i - (range - 1)));
  const data = await (await getStore()).audience(localToIso(`${days[0]}T00:00`)!, new Date().toISOString());

  return (
    <>
      <Topbar title="Audience" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.audience} desc="Les visites du site allosesame.com, sans cookie, et ce qu'elles deviennent">
            <div className="vtabs" role="group" aria-label="Période">
              {RANGES.map((r) => (
                <Link key={r} className={"vtab" + (r === range ? " on" : "")} href={r === 30 ? crm.audience : `${crm.audience}?jours=${r}`}>
                  {r} jours
                </Link>
              ))}
            </div>
          </PageHeadFor>
          {data ? (
            <AudienceReport data={data} days={days} />
          ) : (
            <div className="callout">
              <Icon name="info" />
              <p>
                La mesure d&apos;audience n&apos;est pas encore installée. Exécutez le fichier <code>supabase/migrations/20261130000000_audience.sql</code> dans l&apos;éditeur SQL de Supabase, puis rechargez cette
                page.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
