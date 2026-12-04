import { routes } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/account/login-form";
import { Card } from "@/components/ui/primitives";
import { dict } from "@/i18n/get-dictionary";
import { getSessionUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict.auth.metaTitle, robots: { index: false }, alternates: { canonical: routes.login } };
}

/** Sends people who are already signed in straight to their space. */
async function RedirectIfSignedIn() {
  const user = await getSessionUser();
  // The team's space is on its own address (admin.allosesame.com), with its own sign-in.
  if (user) redirect(routes.account);
  return null;
}

export default async function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-14 sm:py-20">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <Card className="p-7 sm:p-9">
        <h1 className="text-3xl font-semibold text-navy">{dict.auth.title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{dict.auth.lead}</p>
        <div className="mt-7">
          <Suspense>
            <LoginForm
             
              auth={dict.auth}
              errors={{ generic: dict.common.genericError, notConfigured: dict.common.notConfigured }}
            />
          </Suspense>
        </div>
      </Card>
      <p className="mt-6 text-center text-base text-muted-foreground">
        {dict.auth.notClientYet}{" "}
        <Link href={routes.start} className="font-semibold text-primary underline-offset-4 hover:underline">
          {dict.nav.cta}
        </Link>
      </p>
    </div>
  );
}
