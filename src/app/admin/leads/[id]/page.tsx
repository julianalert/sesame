import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { control, fitTone, leadTone, NotesPanel, PageTitle, Panel, Row } from "@/components/admin/ui";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { formatShortDateTime } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { convertLead, updateLeadStatus } from "@/lib/actions/admin";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/cn";
import type { TimePref } from "@/lib/quiz";
import { serviceName } from "@/content/services";
import { offerLabel, zoneLabel } from "@/lib/labels";
import { telHref } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { leadStatuses, type Lead, type Note } from "@/lib/types";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const supabase = await createClient();

  const [leadResult, notesResult] = await Promise.all([
    supabase.from("ladoalado_leads").select("*").eq("id", id).maybeSingle(),
    supabase.from("ladoalado_notes").select("id, created_at, body").eq("lead_id", id).order("created_at", { ascending: false }),
  ]);
  const lead = leadResult.data as Lead | null;
  if (!lead) notFound();
  const notes = (notesResult.data ?? []) as Note[];

  const a = dict.admin;
  const q = dict.quiz;
  const forOther = lead.requester_type !== "self";
  const activities = lead.activities.map(serviceName);

  return (
    <div>
      <Link
        href={"/admin/leads"}
        className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {a.leads.title}
      </Link>
      <PageTitle title={lead.full_name}>
        <div className="flex gap-2">
          <Badge tone={fitTone[lead.fit]} className="text-sm">
            {a.fit[lead.fit]}
          </Badge>
          <Badge tone={leadTone[lead.status]} className="text-sm">
            {a.leadStatus[lead.status]}
          </Badge>
        </div>
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title={a.leads.contact}>
            <dl className="divide-y divide-border">
              <Row label={a.leads.requester}>
                {lead.full_name} · {q.who.options[lead.requester_type]}
              </Row>
              <Row label={a.common.phone}>
                <a href={telHref(lead.phone)} className="text-primary hover:underline">
                  {lead.phone}
                </a>
              </Row>
              <Row label={a.common.email}>
                {lead.email ? (
                  <a href={`mailto:${lead.email}`} className="text-primary hover:underline">
                    {lead.email}
                  </a>
                ) : (
                  a.common.none
                )}
              </Row>
              <Row label={a.leads.method}>{q.contact.methods[lead.contact_method]}</Row>
              {forOther && (
                <>
                  <Row label={a.leads.beneficiary}>{lead.beneficiary_name ?? a.common.none}</Row>
                  <Row label={a.leads.aware}>
                    {lead.beneficiary_aware === null
                      ? a.common.none
                      : lead.beneficiary_aware
                        ? a.leads.yes
                        : a.leads.no}
                  </Row>
                </>
              )}
              <Row label={a.common.date}>{formatShortDateTime(lead.created_at)}</Row>
              {lead.source && <Row label={a.leads.source}>{lead.source}</Row>}
            </dl>
          </Panel>

          <Panel title={a.leads.answers}>
            <dl className="divide-y divide-border">
              <Row label={a.leads.offer}>{offerLabel(lead.offer)}</Row>
              <Row label={a.leads.activities}>{activities.length ? activities.join(", ") : a.common.none}</Row>
              {lead.activity_other && <Row label={a.leads.otherActivity}>{lead.activity_other}</Row>}
              <Row label={a.leads.zone}>{zoneLabel(lead.zone)}</Row>
              <Row label={a.leads.mobility}>{q.mobility.options[lead.mobility]}</Row>
              <Row label={a.leads.rhythm}>{q.rhythm.options[lead.rhythm]}</Row>
              <Row label={a.leads.time}>
                {lead.time_prefs.map((key) => q.time.options[key as TimePref] ?? key).join(", ")}
              </Row>
              {lead.message && <Row label={a.leads.message}>{lead.message}</Row>}
            </dl>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={a.common.status}>
            <form action={updateLeadStatus} className="flex gap-2">
              <input type="hidden" name="id" value={lead.id} />
              {/* `key` remounts the select after a save; React otherwise resets it to the old value. */}
              <select
                key={lead.status}
                name="status"
                defaultValue={lead.status}
                aria-label={a.common.status}
                className={cn(control, "flex-1")}
              >
                {leadStatuses.map((status) => (
                  <option key={status} value={status}>
                    {a.leadStatus[status]}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" className="h-10">
                {a.common.save}
              </Button>
            </form>
            <div className="mt-4 border-t border-border pt-4">
              {lead.client_id ? (
                <ButtonLink
                  href={`/admin/clients/${lead.client_id}`}
                  variant="outline"
                  size="sm"
                  className="h-10 w-full"
                >
                  {a.leads.viewClient}
                </ButtonLink>
              ) : (
                <form action={convertLead}>
                  <input type="hidden" name="id" value={lead.id} />
                  <Button type="submit" variant="outline" size="sm" className="h-10 w-full">
                    {a.leads.convert}
                  </Button>
                </form>
              )}
            </div>
          </Panel>

          <NotesPanel notes={notes} target={{ lead_id: lead.id }} dict={dict} />
        </div>
      </div>
    </div>
  );
}
