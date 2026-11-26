import type { Metadata } from "next";
import { AppBar } from "@/components/app-bar";
import { dict } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  return { title: dict.account.metaTitle, robots: { index: false } };
}

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppBar dict={dict} />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-10 sm:py-12">{children}</main>
    </>
  );
}
