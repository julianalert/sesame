import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ClientForm } from "@/components/admin/client-form";
import { EncounterTable, ScheduleForm, type EncounterWithNames } from "@/components/admin/encounters";
import { Empty, NotesPanel, PageTitle, Panel, planTone } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { formatDate } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { closeRequest } from "@/lib/actions/admin";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Client, ClientRequest, Companion, Note } from "@/lib/types";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const supabase = await createClient();

  const [clientResult, companionsResult, encountersResult, notesResult, requestsResult] = await Promise.all([
    supabase.from("ladoalado_clients").select("*").eq("id", id).maybeSingle(),
    supabase.from("ladoalado_companions").select("id, full_name").eq("active", true).order("full_name"),
    supabase
      .from("ladoalado_encounters")
      .select("*, companions:ladoalado_companions(full_name)")
      .eq("client_id", id)
      .order("starts_at", { ascending: false }),
    supabase.from("ladoalado_notes").select("id, created_at, body").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("ladoalado_requests").select("*").eq("client_id", id).order("created_at", { ascending: false }),
  ]);
  const client = clientResult.data as Client | null;
  if (!client) notFound();
  const companions = (companionsResult.data ?? []) as Pick<Companion, "id" | "full_name">[];
  const encounters = (encountersResult.data ?? []) as EncounterWithNames[];
  const notes = (notesResult.data ?? []) as Note[];
  const requests = (requestsResult.data ?? []) as ClientRequest[];
  const a = dict.admin;

  return (
    <div>
      <Link
        href={"/admin/clients"}
        className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {a.clients.title}
      </Link>
      <PageTitle title={client.full_name}>
        <div className="flex flex-wrap gap-2">
          <Badge tone="primary" className="text-sm">
            {a.planNames[client.plan]}
          </Badge>
          <Badge tone={planTone[client.plan_status]} className="text-sm">
            {a.planStatus[client.plan_status]}
          </Badge>
          <Badge tone={client.user_id ? "success" : "neutral"} className="text-sm">
            {a.clients.access}: {client.user_id ? a.clients.accessOn : a.clients.accessOff}
          </Badge>
          {client.payer_email && (
            <Badge tone={client.share_with_payer ? "success" : "neutral"} className="text-sm">
              {a.clients.share}: {client.share_with_payer ? a.leads.yes : a.leads.no}
            </Badge>
          )}
        </div>
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Panel>
            <ClientForm client={client} companions={companions} dict={dict} />
          </Panel>

          <Panel title={a.encounters.schedule}>
            <ScheduleForm
              dict={dict}
              companions={companions}
              clientId={client.id}
              defaultCompanionId={client.companion_id}
              defaultMinutes={client.encounter_minutes}
            />
          </Panel>

          <section>
            <h2 className="mb-3 text-lg font-semibold text-navy">{a.encounters.title}</h2>
            <EncounterTable encounters={encounters} dict={dict} showClient={false} />
          </section>
        </div>

        <div className="space-y-6">
          <Panel title={a.clients.requests}>
            {requests.length ? (
              <ul className="divide-y divide-border">
                {requests.map((request) => (
                  <li key={request.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-navy">{dict.account.request.kinds[request.kind]}</p>
                      <p className="text-[14px] text-muted-foreground">
                        {[formatDate(request.created_at), request.preferred_time, request.message]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {request.status === "open" ? (
                      <form action={closeRequest}>
                        <input type="hidden" name="id" value={request.id} />
                        <Button type="submit" size="sm" variant="outline">
                          {a.dashboard.markDone}
                        </Button>
                      </form>
                    ) : (
                      <Badge tone="success">{dict.account.request.status.done}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{a.common.empty}</Empty>
            )}
          </Panel>

          <NotesPanel notes={notes} target={{ client_id: client.id }} dict={dict} />
        </div>
      </div>
    </div>
  );
}
