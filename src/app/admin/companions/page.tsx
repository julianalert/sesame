import { control, Empty, FormField, PageTitle, Table, Td } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { dict } from "@/i18n/get-dictionary";
import { saveCompanion, setCompanionActive } from "@/lib/actions/admin";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";
import type { Companion } from "@/lib/types";

export default async function CompanionsPage() {
  await requireStaff();
  const supabase = await createClient();
  const a = dict.admin;

  const [companionsResult, clientsResult] = await Promise.all([
    supabase.from("ladoalado_companions").select("*").order("active", { ascending: false }).order("full_name"),
    supabase.from("ladoalado_clients").select("companion_id").neq("plan_status", "cancelled"),
  ]);
  const companions = (companionsResult.data ?? []) as Companion[];
  const load = new Map<string, number>();
  for (const row of (clientsResult.data ?? []) as Array<{ companion_id: string | null }>) {
    if (row.companion_id) load.set(row.companion_id, (load.get(row.companion_id) ?? 0) + 1);
  }

  return (
    <div>
      <PageTitle title={a.companions.title} />

      <Card className="mb-6">
        <details>
          <summary className="cursor-pointer px-5 py-4 text-base font-semibold text-primary">{a.companions.add}</summary>
          <form action={saveCompanion} className="grid gap-4 border-t border-border p-5 sm:grid-cols-3">
            <FormField label={a.common.name} htmlFor="companion-name">
              <input id="companion-name" name="full_name" required className={control} />
            </FormField>
            <FormField label={a.common.phone} htmlFor="companion-phone">
              <input id="companion-phone" name="phone" type="tel" className={control} />
            </FormField>
            <FormField label={a.common.email} htmlFor="companion-email">
              <input id="companion-email" name="email" type="email" className={control} />
            </FormField>
            <FormField label={a.companions.bio} htmlFor="companion-bio" className="sm:col-span-3">
              <textarea id="companion-bio" name="bio" maxLength={600} className={cn(control, "h-20 py-2")} />
            </FormField>
            <div className="sm:col-span-3">
              <Button type="submit" size="sm" className="h-10">
                {a.common.add}
              </Button>
            </div>
          </form>
        </details>
      </Card>

      {companions.length ? (
        <Table head={[a.common.name, a.common.phone, a.common.email, a.companions.clients, a.common.status, ""]}>
          {companions.map((companion) => (
            <tr key={companion.id}>
              <Td>
                <p className="font-semibold text-navy">{companion.full_name}</p>
                {companion.bio && <p className="max-w-md text-[14px] text-muted-foreground">{companion.bio}</p>}
              </Td>
              <Td className="whitespace-nowrap">{companion.phone ?? a.common.none}</Td>
              <Td>{companion.email ?? a.common.none}</Td>
              <Td>{load.get(companion.id) ?? 0}</Td>
              <Td>
                <Badge tone={companion.active ? "success" : "neutral"}>
                  {companion.active ? a.companions.active : a.companions.inactive}
                </Badge>
              </Td>
              <Td>
                <form action={setCompanionActive}>
                  <input type="hidden" name="id" value={companion.id} />
                  <input type="hidden" name="active" value={String(!companion.active)} />
                  <Button type="submit" size="sm" variant="outline">
                    {companion.active ? a.companions.deactivate : a.companions.activate}
                  </Button>
                </form>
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
