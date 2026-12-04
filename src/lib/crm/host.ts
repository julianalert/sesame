import { site } from "@/lib/site";

/**
 * The admin space has its own address: admin.allosesame.com (admin.localhost
 * on a developer's machine). Its pages live in `src/app/admin`; `src/proxy.ts`
 * serves them at the root of that host and keeps them off the public one.
 */
export const isAdminHost = (host: string | null | undefined) => Boolean(host && host.toLowerCase().startsWith("admin."));

/** Origin of the admin space, without a trailing slash. */
export function adminOrigin(currentHost?: string | null) {
  const configured = process.env.NEXT_PUBLIC_ADMIN_URL?.replace(/\/$/, "");
  if (configured) return configured;
  // On a developer's machine: the same port, on the admin.localhost name.
  if (currentHost && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(currentHost)) {
    return `http://admin.localhost${currentHost.includes(":") ? currentHost.slice(currentHost.indexOf(":")) : ""}`;
  }
  const url = new URL(site.url);
  return url.hostname === "localhost" ? `http://admin.localhost${url.port ? `:${url.port}` : ""}` : `https://admin.${url.hostname.replace(/^www\./, "")}`;
}

/** Only same-site paths are accepted as a destination after signing in. */
export function safePath(value: string | null | undefined, fallback: string) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : fallback;
}
