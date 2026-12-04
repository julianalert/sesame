import type { Metadata } from "next";
import { Topbar } from "@/components/crm/chrome";
import { TasksView } from "@/components/crm/tasks";
import { PageHeadFor, plural } from "@/components/crm/ui";
import { todayIso } from "@/i18n/format";
import { crm } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { taskLinks } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Tâches" };

export default async function TasksPage() {
  await requireCrmStaff();
  const core = await (await getStore()).core();
  const today = todayIso();
  const open = core.tasks.filter((t) => !t.done);
  return (
    <>
      <Topbar title="Tâches" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.tasks} desc={`${plural(open.length, "ouverte", "ouvertes")} · ${open.filter((t) => t.due && t.due < today).length} en retard`} />
          <TasksView
            tasks={core.tasks}
            links={taskLinks(core)}
            clients={core.clients.filter((c) => c.plan_status !== "cancelled").map((c) => ({ id: c.id, name: c.full_name }))}
          />
        </div>
      </div>
    </>
  );
}
