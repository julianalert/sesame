import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SearchDialog, Sidebar, SignOutButton } from "@/components/crm/chrome";
import { CrmLogo, KIND_COLOR } from "@/components/crm/ui";
import { WorkspaceProvider, type SearchEntry, type WorkspaceCounts } from "@/components/crm/workspace";
import { computeAlerts, openAlerts } from "@/lib/crm/alerts";
import { demoRoleCookie, isDemo } from "@/lib/crm/demo";
import { clientPath, crm } from "@/lib/crm/paths";
import { getCrmSession } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";
import { norm } from "@/lib/crm/text";
import { searchIndex } from "@/lib/crm/views";
import { site } from "@/lib/site";
import Loading from "./loading";

/** A whole-page message, for people who are signed in but have nothing to see here. */
function Standalone({ title, children, email }: { title: string; children: React.ReactNode; email: string }) {
  return (
    <div className="login">
      <div className="box wide">
        <CrmLogo className="brand-logo" />
        <h1>{title}</h1>
        <p className="lead">Connecté avec {email}</p>
        {children}
        <SignOutButton className="btn">Se connecter avec une autre adresse</SignOutButton>
      </div>
    </div>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const session = await getCrmSession();
  if (session.status === "signed_out") redirect(crm.login);

  if (session.status === "no_access") {
    return (
      <Standalone title="Cet espace est réservé à l'équipe" email={session.email}>
        <p>
          Votre adresse n&apos;est ni celle d&apos;un administrateur ni celle d&apos;un intervenant. Si vous faites partie de l&apos;équipe, demandez à un administrateur
          d&apos;ajouter cette adresse à votre fiche.
        </p>
        <p>
          Vous êtes client ? Votre espace est ici : <a href={`${site.url}/compte`} style={{ textDecoration: "underline" }}>{site.url.replace(/^https?:\/\//, "")}/compte</a>.
        </p>
      </Standalone>
    );
  }
  if (session.status === "not_installed") {
    return (
      <Standalone title="Une dernière étape avant d'ouvrir l'espace admin" email={session.email}>
        <p>La base de données n&apos;a pas encore reçu les tables de l&apos;espace admin (rapports, tâches, accès des intervenants).</p>
        <ol>
          <li>
            Ouvrez l&apos;éditeur SQL de Supabase et exécutez le fichier <code>supabase/migrations/20261202000000_admin_space.sql</code>.
          </li>
          <li>Rechargez cette page.</li>
        </ol>
      </Standalone>
    );
  }

  const { user } = session;
  const store = await getStore();
  let counts: WorkspaceCounts;
  let index: SearchEntry[];
  if (user.isStaff) {
    const core = await store.core();
    counts = {
      alerts: openAlerts(computeAlerts(core)).length,
      tasks: core.tasks.filter((t) => !t.done).length,
      leads: core.leads.filter((l) => l.status === "new").length,
      clients: core.clients.filter((c) => c.plan_status !== "cancelled").length,
      helpers: core.companions.filter((k) => k.active).length,
    };
    index = searchIndex(core);
  } else {
    const agenda = await store.agenda();
    const clients = agenda?.clients ?? [];
    counts = { alerts: 0, tasks: 0, leads: 0, clients: clients.length, helpers: 0 };
    index = clients.map((c) => ({
      key: `c${c.id}`,
      href: clientPath(c.id),
      name: c.full_name,
      kind: "Client",
      color: KIND_COLOR.client,
      blob: norm([c.full_name, c.address, c.phone].filter(Boolean).join(" ")),
    }));
  }
  const demo = isDemo ? ((await cookies()).get(demoRoleCookie)?.value === "helper" ? "helper" : "admin") : null;

  return (
    <WorkspaceProvider user={{ name: user.name, isStaff: user.isStaff, isHelper: Boolean(user.companionId) }} counts={counts} index={index} demo={demo}>
      <Sidebar />
      <div className="main">{children}</div>
      <SearchDialog />
    </WorkspaceProvider>
  );
}

/**
 * Session guard and chrome of the admin space. Pages guard themselves again
 * (`requireCrm`, `requireCrmStaff`), and the database enforces the same rules.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
