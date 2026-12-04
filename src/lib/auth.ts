import { routes } from "@/lib/site";
import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { isDemo } from "@/lib/crm/demo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string; role: "client" | "staff" };

/** The signed-in person, verified with Supabase on every request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (isDemo) {
    // Demo mode: sample data, nobody signs in.
    await connection();
    return { id: "demo-client", email: "jeanne.mercier@example.fr", role: "client" };
  }
  if (!isSupabaseConfigured) return null;
  // Session checks and everything after them (dates, live data) belong to the
  // request, never to a prerendered or prefetched shell.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("ladoalado_profiles").select("role").eq("id", user.id).maybeSingle();
  let role: unknown = data?.role;
  if (!data) {
    // First visit to Sésame: the database creates the profile, applies
    // the staff allow-list and attaches any client record with this email.
    const created = await supabase.rpc("ladoalado_ensure_profile");
    if (created.error) console.error("ladoalado_ensure_profile failed:", created.error.message);
    role = created.data;
  }
  return { id: user.id, email: user.email ?? "", role: role === "staff" ? "staff" : "client" };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(routes.login);
  return user;
}

