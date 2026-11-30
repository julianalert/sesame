import Link from "next/link";
import { AudienceReport, type AudienceData } from "@/components/admin/audience";
import { PageTitle } from "@/components/admin/ui";
import { Notice } from "@/components/ui/primitives";
import { localToIso, todayIso } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";

const ranges = [7, 30, 90] as const;

/** The last `count` days in France, oldest first, as "2026-11-30". */
function lastDays(count: number) {
  const [year, month, day] = todayIso().split("-").map(Number);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(year, month - 1, day - (count - 1 - i))).toISOString().slice(0, 10),
  );
}

export default async function AudiencePage({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  await requireStaff();
  const { jours } = await searchParams;
  const range = ranges.find((r) => String(r) === jours) ?? 30;
  const a = dict.admin.audience;

  const days = lastDays(range);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ladoalado_audience", {
    p_from: localToIso(`${days[0]}T00:00`),
    p_to: new Date().toISOString(),
  });
  if (error) console.error("ladoalado_audience failed:", error.message);

  return (
    <div>
      <PageTitle title={a.title}>
        <nav aria-label={a.range} className="flex flex-wrap gap-2">
          {ranges.map((r) => (
            <Link
              key={r}
              href={`/admin/audience?jours=${r}`}
              aria-current={r === range ? "true" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
                r === range
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:text-navy",
              )}
            >
              {a.ranges[r]}
            </Link>
          ))}
        </nav>
      </PageTitle>

      {error || !data ? (
        <Notice tone="warning">{a.notInstalled}</Notice>
      ) : (
        <AudienceReport data={data as AudienceData} days={days} dict={dict} />
      )}
    </div>
  );
}
