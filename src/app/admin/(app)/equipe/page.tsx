import type { Metadata } from "next";
import Link from "next/link";
import { Topbar } from "@/components/crm/chrome";
import { AdminForm, RemoveAdminButton } from "@/components/crm/leads";
import { Avatar, Icon, KIND_COLOR, PageHeadFor, Pill, cssVars } from "@/components/crm/ui";
import { crm, helperPath } from "@/lib/crm/paths";
import { requireCrmStaff } from "@/lib/crm/session";
import { getStore } from "@/lib/crm/store";

export const metadata: Metadata = { title: "Équipe et accès" };

export default async function TeamPage() {
  const user = await requireCrmStaff();
  const store = await getStore();
  const [admins, core] = await Promise.all([store.admins(), store.core()]);
  const helpers = core.companions.filter((k) => k.active).sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));

  return (
    <>
      <Topbar title="Équipe et accès" />
      <div className="content">
        <div className="wrap">
          <PageHeadFor href={crm.team} desc="Qui ouvre cet espace, et ce que chacun y voit" />
          <div className="callout blue">
            <Icon name="info" />
            <div className="muted">
              <p>
                Tout le monde se connecte avec son adresse e-mail, sans mot de passe : un lien arrive par e-mail. <b>Les administrateurs</b> voient tout. <b>Les intervenants</b> voient leurs interventions, les
                clients chez qui ils vont (adresse, accès, préférences, jamais les tarifs) et écrivent leurs rapports. <b>Les clients</b> n&apos;ouvrent pas cet espace : ils ont le leur, sur le site.
              </p>
            </div>
          </div>

          <div className="rec-grid">
            <div className="rec-main">
              <section className="rsec" style={cssVars({ "--pc": "var(--c6)" })}>
                <h2 className="sec-h">
                  <Icon name="team" /> Intervenants <span className="cnt">{helpers.length}</span>
                  <span className="end">
                    <Link className="btn sm ghost" href={crm.helpers}>
                      Gérer les fiches →
                    </Link>
                  </span>
                </h2>
                {helpers.length ? (
                  helpers.map((k) => (
                    <Link className="li" key={k.id} href={helperPath(k.id)}>
                      <Avatar name={k.full_name} color={KIND_COLOR.helper} />
                      <span className="n">
                        {k.full_name}
                        <span className="muted"> · {k.email ?? "pas d'e-mail"}</span>
                      </span>
                      {k.user_id ? <Pill color="var(--c3)">Connecté</Pill> : k.email ? <Pill color="var(--c4)">Pas encore connecté</Pill> : <Pill color="var(--c8)">Sans accès</Pill>}
                    </Link>
                  ))
                ) : (
                  <p className="sec-empty">Aucun intervenant actif.</p>
                )}
                <p className="fig-note" style={{ paddingBottom: 6 }}>
                  L&apos;accès d&apos;un intervenant vient de l&apos;e-mail inscrit sur sa fiche : il s&apos;ouvre à sa première connexion, et se ferme quand la fiche passe en « inactif ».
                </p>
              </section>
            </div>
            <aside className="rec-side">
              <section className="rsec" style={cssVars({ "--pc": "var(--c8)" })}>
                <h2 className="sec-h">
                  <Icon name="lock" /> Administrateurs <span className="cnt">{admins.length}</span>
                </h2>
                {admins.map((admin) => (
                  <div className="li" key={admin.email}>
                    <Avatar name={admin.email} color="var(--c7)" round />
                    <span className="n" title={admin.email}>
                      {admin.email}
                      {admin.email === user.email ? <span className="muted"> · vous</span> : null}
                    </span>
                    {admin.signedIn ? null : <Pill color="var(--c4)">Jamais connecté</Pill>}
                    {admin.email === user.email ? null : <RemoveAdminButton address={admin.email} />}
                  </div>
                ))}
                <div style={{ padding: "10px 0 6px" }}>
                  <AdminForm />
                </div>
                <p className="fig-note" style={{ paddingBottom: 6 }}>
                  Un administrateur voit les clients, les tarifs, les demandes et peut modifier tous les rapports. Ne donnez ce rôle qu&apos;aux personnes du bureau.
                </p>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
