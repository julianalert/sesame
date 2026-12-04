import type { Metadata } from "next";
import { Topbar } from "@/components/crm/chrome";
import { NewHelperButton } from "@/components/crm/forms";
import { DataTable, type Row } from "@/components/crm/table";
import { Empty, KIND_COLOR, PageHeadFor, plural } from "@/components/crm/ui";
import { addDays, dayOf, formatDuration, todayIso } from "@/i18n/format";
import { crm, helperPath } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { weekStart } from "@/lib/crm/views";

export const metadata: Metadata = { title: "Intervenants" };

export default async function HelpersPage() {
  await requireCrmStaff();
  const core = await (await getStore()).core();
  const today = todayIso();
  const monday = weekStart(today);
  const live = core.encounters.filter((e) => e.status === "scheduled" || e.status === "completed");

  const rows: Row[] = [...core.companions]
    .sort((a, b) => Number(b.active) - Number(a.active) || a.full_name.localeCompare(b.full_name, "fr"))
    .map((k) => {
      const mine = live.filter((e) => e.companion_id === k.id);
      const week = mine.filter((e) => dayOf(e.starts_at) >= monday && dayOf(e.starts_at) < addDays(monday, 7));
      const minutes = week.reduce((sum, e) => sum + e.duration_minutes, 0);
      const done = mine.filter((e) => e.status === "completed" && dayOf(e.starts_at) >= addDays(today, -30));
      const reported = done.filter((e) => core.reports.some((r) => r.encounter_id === e.id)).length;
      const clients = core.clients.filter((c) => c.companion_id === k.id && c.plan_status === "active").length;
      return {
        id: k.id,
        href: helperPath(k.id),
        cells: {
          name: { text: k.full_name, avatar: KIND_COLOR.helper },
          status: { text: k.active ? "Actif" : "Inactif", pill: { color: k.active ? "var(--c3)" : "var(--fg3)", status: true } },
          access: {
            text: k.user_id ? "Connecté" : k.email ? "Invité, pas encore connecté" : "Sans e-mail",
            pill: { color: k.user_id ? "var(--c3)" : k.email ? "var(--c4)" : "var(--c8)" },
          },
          clients: { text: clients ? String(clients) : "", sort: clients },
          week: { text: week.length ? `${plural(week.length, "intervention", "interventions")} · ${formatDuration(minutes)}` : "", sort: minutes },
          reports: { text: done.length ? `${reported} / ${done.length}` : "", sort: done.length ? reported / done.length : -1, cls: done.length && reported < done.length ? "late" : undefined },
          phone: { text: k.phone ?? "" },
          email: { text: k.email ?? "" },
        },
      };
    });

  return (
    <>
      <Topbar title="Intervenants" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.helpers} desc={`${plural(core.companions.filter((k) => k.active).length, "intervenant actif", "intervenants actifs")} · chacun se connecte ici avec son e-mail pour voir ses interventions et écrire ses rapports`} />
          <DataTable
            columns={[
              { key: "name", label: "Nom", icon: "title" },
              { key: "status", label: "Statut", icon: "select" },
              { key: "access", label: "Accès à l'espace", icon: "lock" },
              { key: "clients", label: "Clients attitrés", icon: "user", num: true },
              { key: "week", label: "Cette semaine", icon: "calendar" },
              { key: "reports", label: "Rapports (30 j)", icon: "doc" },
              { key: "phone", label: "Téléphone", icon: "phone" },
              { key: "email", label: "E-mail", icon: "at" },
            ]}
            rows={rows}
            filters={[{ key: "status", label: "Statut" }]}
            searchLabel="Rechercher un intervenant…"
            noun={["intervenant", "intervenants"]}
            actions={<NewHelperButton />}
            empty={<Empty title="Aucun intervenant">Ajoutez les personnes qui interviennent chez vos clients.</Empty>}
          />
        </div>
      </div>
    </>
  );
}
