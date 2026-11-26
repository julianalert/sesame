import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "outline" | "ghost" | "link" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-[transform,background-color,border-color,color] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.15em] [&_svg]:shrink-0";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:bg-primary-hover",
  outline:
    "border border-navy/20 bg-surface/80 text-navy shadow-sm hover:border-navy/40 hover:bg-surface",
  ghost: "text-navy hover:bg-accent",
  link: "rounded-md text-primary underline-offset-4 hover:underline",
  danger: "border border-destructive/30 bg-surface text-destructive hover:bg-destructive-soft",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-12 px-5 text-base",
  // Long labels wrap on narrow phones rather than push the page sideways.
  lg: "min-h-14 px-5 py-2 text-base max-sm:whitespace-normal max-sm:text-left sm:px-7 sm:text-lg",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(base, variants[variant], variant === "link" ? "px-0 py-1 text-base" : sizes[size], className);
}

type Extra = { variant?: Variant; size?: Size };

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & Extra) {
  return <button className={buttonClass({ variant, size, className })} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Extra) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />;
}
