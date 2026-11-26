import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** Keeps the Supabase session cookie fresh for signed-in visitors. Nothing else. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (isSupabaseConfigured && hasSession) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    await supabase.auth.getUser();
  }

  return response;
}

export const config = {
  // Everything except Next internals, the auth callback, and files with an extension.
  matcher: ["/((?!_next|auth|api|.*\\..*).*)"],
};
