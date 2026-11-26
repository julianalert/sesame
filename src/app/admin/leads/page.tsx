import Link from "next/link";
import { Empty, fitTone, leadTone, PageTitle, Table, Td } from "@/components/admin/ui";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { zoneLabel } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { leadStatuses, type Lead, type LeadStatus } from "@/lib/types";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff();
  const { status } = await searchParams;
  const filter = leadStatuses.includes(status as LeadStatus) ? (status as LeadStatus) : null;
  const a = dict.admin;

  const supabase = await createClient();
  let query = supabase.from("ladoalado_leads").select("*").order("created_at", { ascending: false }).limit(200);
  if (filter) query = query.eq("status", filter);
  const leads = ((await query).data ?? []) as Lead[];

  const base = "/admin/leads";
  const chip = (active: boolean) =>
    cn(
      "whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-surface text-muted-foreground hover:text-navy",
    );

  return (
    <div>
      <PageTitle title={a.leads.title} />
      <nav aria-label={a.common.status} className="mb-5 flex flex-wrap gap-2">
        <Link href={base} className={chip(!filter)}>
          {a.common.all}
        </Link>
        {leadStatuses.map((s) => (
          <Link key={s} href={`${base}?status=${s}`} className={chip(filter === s)}>
            {a.leadStatus[s]}
          </Link>
        ))}
      </nav>

      {leads.length ? (
        <Table head={[a.common.date, a.common.name, a.leads.for, a.leads.zone, a.leads.fit, a.common.status]}>
          {leads.map((lead) => (
            <tr key={lead.id}>
              <Td className="whitespace-nowrap text-muted-foreground">{formatDate(lead.created_at)}</Td>
              <Td>
                <Link
                  href={`/admin/leads/${lead.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {lead.full_name}
                </Link>
                <p className="text-[14px] text-muted-foreground">{lead.phone}</p>
              </Td>
              <Td>{dict.quiz.who.options[lead.requester_type]}</Td>
              <Td>{zoneLabel(lead.zone)}</Td>
              <Td>
                <Badge tone={fitTone[lead.fit]}>{a.fit[lead.fit]}</Badge>
              </Td>
              <Td>
                <Badge tone={leadTone[lead.status]}>{a.leadStatus[lead.status]}</Badge>
              </Td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>{a.common.empty}</Empty>
      )}
    </div>
  );
}
