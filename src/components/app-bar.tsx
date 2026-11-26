import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import type { Dictionary } from "@/i18n/get-dictionary";
import { signOut } from "@/lib/actions/auth";
import { routes } from "@/lib/site";

/** Top bar shared by the client space and the CRM. */
export function AppBar({ dict, children }: { dict: Dictionary; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 bg-navy text-white shadow-sm">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-10">
        <Link href={routes.home} aria-label={dict.common.homeLabel}>
          <Logo />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          {children}
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-base font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" aria-hidden />
              <span className="hidden sm:inline">{dict.account.signOut}</span>
              <span className="sr-only sm:hidden">{dict.account.signOut}</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
