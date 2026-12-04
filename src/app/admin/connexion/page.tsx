import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CrmLoginForm } from "@/components/crm/login-form";
import { CrmLogo } from "@/components/crm/ui";
import { crm } from "@/lib/crm/paths";
import { getCrmSession } from "@/lib/crm/session";

export const metadata: Metadata = { title: "Connexion" };

/** Sends people who are already signed in straight to the space. */
async function RedirectIfSignedIn() {
  const session = await getCrmSession();
  if (session.status !== "signed_out") redirect(crm.home);
  return null;
}

export default function LoginPage() {
  return (
    <div className="login">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="box">
        <CrmLogo className="brand-logo" />
        <h1>Espace admin</h1>
        <p className="lead">Pour l&apos;équipe Sésame : le bureau et les intervenants.</p>
        <Suspense>
          <CrmLoginForm />
        </Suspense>
        <p className="fine">
          Vous recevez un lien de connexion par e-mail, sans mot de passe. Seules les adresses de l&apos;équipe ouvrent cet espace.
        </p>
      </div>
    </div>
  );
}
