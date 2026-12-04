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

/**
 * The address a sign-in link may point to. The link carries what opens the
 * account, so it only ever goes to one of our own addresses: the site, the
 * admin space, this deployment, and local names on a developer's machine.
 * Anything else (a forged `Origin` header) gets the site's address.
 */
export function trustedOrigin(origin: string | null | undefined) {
  let url: URL;
  try {
    url = new URL(origin ?? "");
  } catch {
    return site.url;
  }
  const home = new URL(site.url);
  const bare = (host: string) => host.replace(/^www\./, "");
  const ours =
    (url.protocol === home.protocol && bare(url.host) === bare(home.host)) ||
    url.origin === adminOrigin() ||
    [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].some((host) => host && url.origin === `https://${host}`) ||
    (process.env.NODE_ENV !== "production" && /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(url.hostname));
  return ours ? url.origin : site.url;
}
