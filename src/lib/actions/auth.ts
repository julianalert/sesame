"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { todayIso } from "@/i18n/format";
import { isAdminHost, safePath, trustedOrigin } from "@/lib/crm/host";
import { isEmailConfigured, loginEmail, sendEmail } from "@/lib/email";
import { routes } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminClient, createClient, isAdminConfigured } from "@/lib/supabase/server";

export type MagicLinkState = {
  /** `limit`: too many sign-in e-mails were asked for; see the migration `login_links.sql`. */
  status: "idle" | "sent" | "invalid" | "error" | "limit" | "not_configured";
  email?: string;
};

/**
 * Sends the sign-in link. The app writes and sends the e-mail itself, through
 * Resend: Supabase only makes the one-time token. When Resend is not set up
 * (`RESEND_API_KEY`), or the migration that caps the sendings has not run,
 * Supabase sends its own e-mail as before.
 */
export async function requestMagicLink(_prev: MagicLinkState, formData: FormData): Promise<MagicLinkState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "invalid", email };
  if (!isSupabaseConfigured) {
    return { status: process.env.NODE_ENV === "production" ? "error" : "not_configured", email };
  }

  const headerList = await headers();
  // The link opens the account: it only ever points to one of our own addresses.
  const origin = trustedOrigin(headerList.get("origin"));
  // The admin space signs in with the same form and lands on its own home page.
  const next = encodeURIComponent(safePath(String(formData.get("next") ?? ""), routes.account));

  if (isEmailConfigured && isAdminConfigured) {
    const outcome = await sendLoginEmail(email, origin, next, headerList);
    if (outcome !== "fallback") return { status: outcome, email };
  }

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

/** Changes every day and cannot be turned back into an IP address. */
function hashIp(headerList: Headers) {
  const ip = headerList.get("x-forwarded-for")?.split(",")[0].trim() || headerList.get("x-real-ip") || "";
  const secret = process.env.AUDIENCE_SALT ?? process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return ip ? createHmac("sha256", secret).update(`login|${todayIso()}|${ip}`).digest("hex").slice(0, 24) : null;
}

/** `fallback`: the database cannot cap the sendings yet, so Supabase sends its own e-mail. */
async function sendLoginEmail(
  email: string,
  origin: string,
  next: string,
  headerList: Headers,
): Promise<"sent" | "limit" | "error" | "fallback"> {
  const admin = createAdminClient();

  const allowed = await admin.rpc("ladoalado_login_request", { p_email: email, p_ip_hash: hashIp(headerList) });
  if (allowed.error) {
    console.error("ladoalado_login_request failed (has the migration login_links.sql run?):", allowed.error.message);
    return "fallback";
  }
  // One left less than a minute ago: it is in the mailbox, or on its way.
  if (allowed.data === "wait") return "sent";
  if (allowed.data !== "send") return "limit";

  // Creates the account on a first visit, like the e-mail Supabase sends.
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const token = link.data.properties?.hashed_token;
  let sent = false;
  if (link.error || !token) {
    console.error("generateLink failed:", link.error?.message ?? "no token");
  } else {
    const type = link.data.properties?.verification_type ?? "magiclink";
    const url = `${origin}/auth/callback?token_hash=${encodeURIComponent(token)}&type=${type}&next=${next}`;
    sent = await sendEmail(email, loginEmail({ link: url, admin: isAdminHost(new URL(origin).host) }));
  }
  if (sent) return "sent";

  // Nothing left: the person may try again at once.
  const cancelled = await admin.rpc("ladoalado_login_cancel", { p_email: email });
  if (cancelled.error) console.error("ladoalado_login_cancel failed:", cancelled.error.message);
  return "error";
}

/** Signs out. A form may send `to=login` to land on the sign-in page, to use another e-mail. */
export async function signOut(formData: FormData) {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(formData.get("to") === "login" ? routes.login : routes.home);
}
