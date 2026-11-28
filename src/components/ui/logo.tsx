import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { logoPath, logoViewBox } from "./logo-path";

/** The wordmark, drawn inline so it takes the colour of the bar it sits on. */
export function Logo({ tone = "onNavy", className }: { tone?: "onNavy" | "onLight"; className?: string }) {
  return (
    <svg
      viewBox={logoViewBox}
      role="img"
      aria-label={site.name}
      className={cn("block h-7 w-auto sm:h-8", tone === "onNavy" ? "text-white" : "text-navy", className)}
    >
      <path d={logoPath} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
