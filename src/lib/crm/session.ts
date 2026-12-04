import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getSessionUser } from "@/lib/auth";
import { isDemo } from "./demo";
import { demoIds } from "./demo-store";
import { crm } from "./paths";
import { getStore } from "./store";

/**
 * Who is using the admin space. Two kinds of people get in:
 *   staff   → everything;
 *   helpers → their visits, the clients they visit and the reports.
 * Someone can be both (staff who also make visits).
 */
export type CrmUser = {
  id: string;
  email: string;
  name: string;
  isStaff: boolean;
  /** Their record in the helpers list, when they have one. */
  companionId: string | null;
};

export type CrmSession =
  | { status: "signed_out" }
  /** Staff, but the admin-space migration has not been run on the database. */
  | { status: "not_installed"; email: string }
  /** Signed in, but neither staff nor a helper. */
  | { status: "no_access"; email: string }
  | { status: "ok"; user: CrmUser };

function nameFromEmail(email: string) {
  const first = email.split("@")[0].split(/[._-]/)[0];
  return first ? first.charAt(0).toLocaleUpperCase("fr") + first.slice(1) : email;
}

export const getCrmSession = cache(async (): Promise<CrmSession> => {
  const store = await getStore();

  if (isDemo) {
    await connection();
    const who = (await store.whoami())!;
    const helper = who.role !== "staff";
    return {
      status: "ok",
      user: {
        id: helper ? demoIds.helperUser : demoIds.staff,
        email: helper ? "nadia@example.fr" : "julien@example.fr",
        name: who.full_name ?? "",
        isStaff: !helper,
        companionId: who.companion_id,
      },
    };
  }

  const session = await getSessionUser();
  if (!session) return { status: "signed_out" };

  const who = await store.whoami();
  if (who === undefined) {
    return session.role === "staff"
      ? { status: "not_installed", email: session.email }
      : { status: "no_access", email: session.email };
  }
  const isStaff = who?.role === "staff";
  const companionId = who?.companion_id ?? null;
  if (!isStaff && !companionId) return { status: "no_access", email: session.email };

  return {
    status: "ok",
    user: {
      id: session.id,
      email: session.email,
      name: who?.full_name?.trim() || nameFromEmail(session.email),
      isStaff,
      companionId,
    },
  };
});

/**
 * Page guard: staff or helper. The layout shows the sign-in, "no access" and
 * "not installed" screens; a page reached without a valid session never
 * renders its data. The database enforces the same rules.
 */
export async function requireCrm(): Promise<CrmUser> {
  const session = await getCrmSession();
  if (session.status === "signed_out") redirect(crm.login);
  if (session.status !== "ok") notFound();
  return session.user;
}

/** Page guard: staff only. A helper is sent back to their home page. */
export async function requireCrmStaff(): Promise<CrmUser> {
  const user = await requireCrm();
  if (!user.isStaff) redirect(crm.home);
  return user;
}
