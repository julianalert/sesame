import Link from "next/link";
import { EncounterTable, type EncounterWithNames } from "@/components/admin/encounters";
import { Empty, fitTone, leadTone, PageTitle, Panel, Stat } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { formatDate, monthStartIso } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { closeRequest } from "@/lib/actions/admin";
import { requireStaff } from "@/lib/auth";
import { zoneLabel } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ClientRequest, Lead } from "@/lib/types";

type RequestWithClient = ClientRequest & { clients: { full_name: string } | null };

export default async function AdminDashboard() {
  await requireStaff();
  const supabase = await createClient();
  const a = dict.admin;

  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 86_400_000).toISOString();
  const monthStart = monthStartIso(now);
  const count = { count: "exact" as const, head: true };

  const [newLeads, activeClients, discoveries, subscriptions, upcoming, requests, latestLeads, monthEncounters] =
    await Promise.all([
      supabase.from("ladoalado_leads").select("id", count).eq("status", "new"),
      supabase.from("ladoalado_clients").select("id", count).eq("plan", "subscription").eq("plan_status", "active"),
      supabase.from("ladoalado_leads").select("id", count).in("status", ["discovery_done", "subscribed"]),
      supabase.from("ladoalado_leads").select("id", count).eq("status", "subscribed"),
      supabase
        .from("ladoalado_encounters")
        .select("*, clients:ladoalado_clients(full_name), companions:ladoalado_companions(full_name)")
        .eq("status", "scheduled")
        .gte("starts_at", now.toISOString())
        .lte("starts_at", inSevenDays)
        .order("starts_at"),
      supabase
        .from("ladoalado_requests")
        .select("*, clients:ladoalado_clients(full_name)")
        .eq("status", "open")
        .order("created_at", { ascending: false }),
      supabase.from("ladoalado_leads").select("*").order("created_at", { ascending: false }).limit(6),
      supabase.from("ladoalado_encounters").select("status, actual_minutes").gte("starts_at", monthStart),
    ]);

  const upcomingRows = (upcoming.data ?? []) as EncounterWithNames[];
  const requestRows = (requests.data ?? []) as RequestWithClient[];
  const leadRows = (latestLeads.data ?? []) as Lead[];
  const month = (monthEncounters.data ?? []) as Array<{ status: string; actual_minutes: number | null }>;
  const timed = month.filter((e) => e.actual_minutes);
  const average = timed.length
    ? Math.round(timed.reduce((sum, e) => sum + (e.actual_minutes ?? 0), 0) / timed.length)
    : null;

  return (
    <div className="space-y-8">
      <PageTitle title={a.dashboard.title} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={a.dashboard.newLeads} value={newLeads.count ?? 0} />
        <Stat label={a.dashboard.activeClients} value={activeClients.count ?? 0} />
        <Stat label={a.dashboard.upcoming} value={upcomingRows.length} />
        <Stat label={a.dashboard.openRequests} value={requestRows.length} />
      </div>

      <Panel title={a.dashboard.pilot}>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            [a.dashboard.discoveries, discoveries.count ?? 0],
            [a.dashboard.subscriptions, subscriptions.count ?? 0],
            [a.dashboard.completedMonth, month.filter((e) => e.status === "completed").length],
            [a.dashboard.cancelledMonth, month.filter((e) => e.status.startsWith("cancelled")).length],
            [a.dashboard.avgMinutes, average ? `${average} ${dict.common.minutes}` : a.common.none],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[15px] text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold text-navy">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title={a.dashboard.latestLeads}
          aside={
            <Link href={"/admin/leads"} className="text-[15px] font-semibold text-primary hover:underline">
              {a.common.all}
            </Link>
          }
        >
          {leadRows.length ? (
            <ul className="divide-y divide-border">
              {leadRows.map((lead) => (
                <li key={lead.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/leads/${lead.id}`}
                      className="font-semibold text-navy hover:text-primary hover:underline"
                    >
                      {lead.full_name}
                    </Link>
                    <p className="text-[14px] text-muted-foreground">
                      {formatDate(lead.created_at)} · {zoneLabel(lead.zone)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Badge tone={fitTone[lead.fit]}>{a.fit[lead.fit]}</Badge>
                    <Badge tone={leadTone[lead.status]}>{a.leadStatus[lead.status]}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{a.common.empty}</Empty>
          )}
        </Panel>

        <Panel title={a.dashboard.requests}>
          {requestRows.length ? (
            <ul className="divide-y divide-border">
              {requestRows.map((request) => (
                <li key={request.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy">
                      <Link href={`/admin/clients/${request.client_id}`} className="hover:underline">
                        {request.clients?.full_name}
                      </Link>{" "}
                      · {dict.account.request.kinds[request.kind]}
                    </p>
                    <p className="text-[14px] text-muted-foreground">
                      {[formatDate(request.created_at), request.preferred_time, request.message]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <form action={closeRequest}>
                    <input type="hidden" name="id" value={request.id} />
                    <Button type="submit" size="sm" variant="outline">
                      {a.dashboard.markDone}
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{a.common.empty}</Empty>
          )}
        </Panel>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy">{a.dashboard.nextEncounters}</h2>
        <EncounterTable encounters={upcomingRows} dict={dict} />
      </section>
    </div>
  );
}
