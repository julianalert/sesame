import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminOrigin, isAdminHost } from "@/lib/crm/host";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Two jobs:
 *   1. the admin space answers at the root of admin.allosesame.com, and only
 *      there: `/clients` on that host is the page `src/app/admin/clients`, and
 *      `/admin/...` on the public site is sent to the admin host;
 *   2. the Supabase session cookie is kept fresh for signed-in visitors.
 */
export async function proxy(request: NextRequest) {
  const host = request.headers.get("host");
  const { pathname, search } = request.nextUrl;
  const underAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const clean = underAdmin ? pathname.slice("/admin".length) || "/" : pathname;

  if (isAdminHost(host)) {
    // One address per page: /admin/clients is /clients here.
    if (underAdmin) return NextResponse.redirect(new URL(clean + search, request.url));
  } else if (underAdmin) {
    return NextResponse.redirect(`${adminOrigin(host)}${clean === "/" ? "" : clean}${search}`);
  }

  const next = () => {
    if (!isAdminHost(host)) return NextResponse.next({ request });
    const url = request.nextUrl.clone();
    url.pathname = `/admin${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url, { request });
  };
  let response = next();

  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (isSupabaseConfigured && hasSession) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = next();
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    await supabase.auth.getUser();
  }

  return response;
}

export const config = {
  // Everything except Next internals, the auth callback, the API and files with an extension.
  matcher: ["/((?!_next|auth|api|.*\\..*).*)"],
};
