"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safePath } from "@/lib/crm/host";
import { routes, site } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type MagicLinkState = {
  status: "idle" | "sent" | "invalid" | "error" | "not_configured";
  email?: string;
};

export async function requestMagicLink(_prev: MagicLinkState, formData: FormData): Promise<MagicLinkState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "invalid", email };
  if (!isSupabaseConfigured) {
    return { status: process.env.NODE_ENV === "production" ? "error" : "not_configured", email };
  }

  const origin = (await headers()).get("origin") ?? site.url;
  // The admin space signs in with the same form and lands on its own home page.
  const next = encodeURIComponent(safePath(String(formData.get("next") ?? ""), routes.account));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${next}` },
  });
  if (error) {
    console.error("requestMagicLink failed:", error.message);
    return { status: "error", email };
  }
  return { status: "sent", email };
}

/** Signs out. A form may send `to=login` to land on the sign-in page, to use another e-mail. */
export async function signOut(formData: FormData) {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(formData.get("to") === "login" ? routes.login : routes.home);
}
