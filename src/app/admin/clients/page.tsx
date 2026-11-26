import Link from "next/link";
import { ClientForm } from "@/components/admin/client-form";
import { Empty, PageTitle, planTone, Table, Td } from "@/components/admin/ui";
import { Badge, Card } from "@/components/ui/primitives";
import { formatDuration, monthStartIso } from "@/i18n/format";
import { dict } from "@/i18n/get-dictionary";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Client, Companion } from "@/lib/types";

type ClientRow = Client & { companions: { full_name: string } | null };

export default async function ClientsPage() {
  await requireStaff();
  const supabase = await createClient();
  const a = dict.admin;

  const [clientsResult, companionsResult, monthResult] = await Promise.all([
    supabase.from("ladoalado_clients").select("*, companions:ladoalado_companions(full_name)").order("full_name"),
    supabase.from("ladoalado_companions").select("id, full_name").eq("active", true).order("full_name"),
    supabase
      .from("ladoalado_encounters")
      .select("client_id")
      .in("status", ["scheduled", "completed"])
      .gte("starts_at", monthStartIso()),
  ]);
  const clients = (clientsResult.data ?? []) as ClientRow[];
  const companions = (companionsResult.data ?? []) as Pick<Companion, "id" | "full_name">[];
  const used = new Map<string, number>();
  for (const row of (monthResult.data ?? []) as Array<{ client_id: string }>) {
    used.set(row.client_id, (used.get(row.client_id) ?? 0) + 1);
  }

  return (
    <div>
      <PageTitle title={a.clients.title} />

      <Card className="mb-6">
        <details>
          <summary className="cursor-pointer px-5 py-4 text-base font-semibold text-primary">{a.clients.new}</summary>
          <div className="border-t border-border p-5">
            <ClientForm companions={companions} dict={dict} />
          </div>
        </details>
      </Card>

      {clients.length ? (
        <Table
          head={[a.common.name, a.clients.plan, a.common.status, a.clients.companion, a.clients.thisMonth, a.clients.access]}
        >
          {clients.map((client) => (
            <tr key={client.id}>
              <Td>
                <Link
                  href={`/admin/clients/${client.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {client.full_name}
                </Link>
                {client.payer_name && (
                  <p className="text-[14px] text-muted-foreground">
                    {a.clients.payerName}: {client.payer_name}
                  </p>
                )}
              </Td>
              <Td>
                {a.planNames[client.plan]}
                {client.plan === "subscription" && client.frequency && (
                  <p className="text-[14px] text-muted-foreground">
                    {dict.quiz.rhythm.options[client.frequency]} · {formatDuration(client.encounter_minutes)}
                  </p>
                )}
              </Td>
              <Td>
                <Badge tone={planTone[client.plan_status]}>{a.planStatus[client.plan_status]}</Badge>
              </Td>
              <Td>{client.companions?.full_name ?? a.common.none}</Td>
              <Td className="whitespace-nowrap">
                {used.get(client.id) ?? 0}
              </Td>
              <Td>
                <Badge tone={client.user_id || client.payer_user_id ? "success" : "neutral"}>
                  {client.user_id || client.payer_user_id ? a.clients.accessOn : a.clients.accessOff}
                </Badge>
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
