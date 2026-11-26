import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

/** The lowercase wordmark, on its own. */
export function Logo({ tone = "onNavy" }: { tone?: "onNavy" | "onLight" }) {
  return (
    <span
      className={cn(
        "block truncate text-2xl font-extrabold lowercase tracking-tight",
        tone === "onNavy" ? "text-white" : "text-navy",
      )}
    >
      {site.name}
    </span>
  );
}
