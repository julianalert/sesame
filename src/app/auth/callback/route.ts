import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { routes } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Only same-site paths are accepted as a post-login destination. */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : routes.account;
}

/**
 * Landing point of the e-mail link. Handles both link formats Supabase can
 * send: `?code=` (PKCE, the default) and `?token_hash=&type=` (custom template,
 * which also works when the link is opened on another device).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const destination = request.nextUrl.clone();
  destination.search = "";

  let ok = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;
    if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (ok) {
    destination.pathname = next;
  } else {
    destination.pathname = routes.login;
    destination.searchParams.set("error", "link");
  }
  return NextResponse.redirect(destination);
}
