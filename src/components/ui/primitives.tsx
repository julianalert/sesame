import type { ComponentProps, ReactNode } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-10", className)} {...props} />;
}

/** Small uppercase label that opens a section. `rule` adds the hero's leading line. */
export function Eyebrow({
  children,
  rule = false,
  tone = "primary",
  className,
}: {
  children: ReactNode;
  rule?: boolean;
  tone?: "primary" | "onNavy";
  className?: string;
}) {
  return (
    <p
      className={cn(
        "mb-3 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em]",
        tone === "primary" ? "text-primary" : "text-white/65",
        className,
      )}
    >
      {rule && <span aria-hidden className="h-px w-7 bg-current" />}
      {children}
    </p>
  );
}

/** The brand slogan with its blue heart. Sits on the navy sections. */
export function Slogan({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 font-semibold uppercase tracking-[0.14em]", className)}>
      {children}
      <Heart aria-hidden className="size-[1.15em] shrink-0 fill-current text-[oklch(70%_0.15_250)]" />
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  className,
  id,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <header className={cn("max-w-2xl", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">
        {title}
      </h2>
      {lead && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{lead}</p>}
    </header>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-lg border border-border bg-surface shadow-card", className)}
      {...props}
    />
  );
}

type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

const badgeTones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-accent text-accent-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive-soft text-destructive",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        badgeTones[tone],
        className,
      )}
      {...props}
    />
  );
}
export type BadgeTone = Tone;

/** Inline status message for form results. */
export function Notice({
  tone = "primary",
  className,
  ...props
}: ComponentProps<"div"> & { tone?: Tone }) {
  return (
    <div
      role="status"
      className={cn("rounded-lg px-4 py-3 text-base font-medium", badgeTones[tone], className)}
      {...props}
    />
  );
}
