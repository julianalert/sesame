"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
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
  const next = encodeURIComponent(routes.account);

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

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(routes.home);
}
