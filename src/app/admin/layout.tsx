import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { AppBar } from "@/components/app-bar";
import { dict } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict.admin.metaTitle, robots: { index: false } };
}

/** Chrome only: each page guards itself with requireStaff(), and RLS guards the data. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const nav = dict.admin.nav;
  const items = [
    { path: "/admin", label: nav.dashboard },
    { path: "/admin/leads", label: nav.leads },
    { path: "/admin/clients", label: nav.clients },
    { path: "/admin/encounters", label: nav.encounters },
    { path: "/admin/companions", label: nav.companions },
    { path: "/admin/audience", label: nav.audience },
  ];
  return (
    <>
      <AppBar dict={dict} />
      <Suspense>
        <AdminNav items={items} />
      </Suspense>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-10">{children}</main>
    </>
  );
}
