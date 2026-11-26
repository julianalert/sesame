import { EncounterTable, ScheduleForm, type EncounterWithNames } from "@/components/admin/encounters";
import { PageTitle } from "@/components/admin/ui";
import { Card } from "@/components/ui/primitives";
import { dict } from "@/i18n/get-dictionary";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Companion } from "@/lib/types";

export default async function EncountersPage() {
  await requireStaff();
  const supabase = await createClient();
  const a = dict.admin;
  const nowIso = new Date().toISOString();
  const select = "*, clients:ladoalado_clients(full_name), companions:ladoalado_companions(full_name)";

  const [upcomingResult, pastResult, clientsResult, companionsResult] = await Promise.all([
    supabase.from("ladoalado_encounters").select(select).gte("starts_at", nowIso).order("starts_at").limit(100),
    supabase
      .from("ladoalado_encounters")
      .select(select)
      .lt("starts_at", nowIso)
      .order("starts_at", { ascending: false })
      .limit(50),
    supabase.from("ladoalado_clients").select("id, full_name, companion_id").neq("plan_status", "cancelled").order("full_name"),
    supabase.from("ladoalado_companions").select("id, full_name").eq("active", true).order("full_name"),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle title={a.encounters.title} />

      <Card>
        <details>
          <summary className="cursor-pointer px-5 py-4 text-base font-semibold text-primary">
            {a.encounters.schedule}
          </summary>
          <div className="border-t border-border p-5">
            <ScheduleForm
              dict={dict}
              clients={(clientsResult.data ?? []) as Array<{ id: string; full_name: string; companion_id: string | null }>}
              companions={(companionsResult.data ?? []) as Pick<Companion, "id" | "full_name">[]}
            />
          </div>
        </details>
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy">{a.encounters.upcoming}</h2>
        <EncounterTable encounters={(upcomingResult.data ?? []) as EncounterWithNames[]} dict={dict} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy">{a.encounters.past}</h2>
        <EncounterTable encounters={(pastResult.data ?? []) as EncounterWithNames[]} dict={dict} />
      </section>
    </div>
  );
}
