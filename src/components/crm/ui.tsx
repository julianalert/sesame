import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { logoPath, logoViewBox } from "@/components/ui/logo-path";
import { crm } from "@/lib/crm/paths";
import { Icon } from "./icons";

export { Icon };

/** A style that carries CSS variables, e.g. `{ "--pc": "var(--c1)" }`. */
export const cssVars = (vars: Record<string, string>) => vars as CSSProperties;

/** Pages of the admin space: label, icon and colour (sidebar, breadcrumb, page heads, search). */
export type PageMeta = { href: string; label: string; icon: string; color: string; staff: boolean };
export const PAGES: PageMeta[] = [
  { href: crm.home, label: "Accueil", icon: "home", color: "var(--c4)", staff: false },
  { href: crm.alerts, label: "Alertes", icon: "bell", color: "var(--c8)", staff: true },
  { href: crm.tasks, label: "Tâches", icon: "check", color: "var(--accent)", staff: true },
  { href: crm.planning, label: "Planning", icon: "calendar", color: "var(--c3)", staff: true },
  { href: crm.reports, label: "Rapports", icon: "doc", color: "var(--c7)", staff: false },
  { href: crm.leads, label: "Demandes", icon: "inbox", color: "var(--c2)", staff: true },
  { href: crm.clients, label: "Clients", icon: "user", color: "var(--c1)", staff: false },
  { href: crm.helpers, label: "Intervenants", icon: "team", color: "var(--c6)", staff: true },
  { href: crm.stats, label: "Statistiques", icon: "chart", color: "var(--c5)", staff: true },
  { href: crm.audience, label: "Audience", icon: "globe", color: "var(--c1)", staff: true },
  { href: crm.team, label: "Équipe et accès", icon: "lock", color: "var(--fg2)", staff: true },
];
export const pageMeta = (href: string) => PAGES.find((p) => p.href === href);

/** Colours of the three kinds of records. */
export const KIND_COLOR = { client: "var(--c1)", lead: "var(--c2)", helper: "var(--c6)" } as const;

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toLocaleUpperCase("fr");
}

export function Avatar({ name, color, size, round }: { name: string; color?: string; size?: "lg" | "xl"; round?: boolean }) {
  return (
    <span
      className={"avatar" + (size ? " " + size : "") + (round ? " round" : "")}
      style={cssVars({ "--pc": color || "var(--c1)" })}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Link to a record, underlined like a relation. */
export function Chip({ href, name, color, extra }: { href: string; name: string; color?: string; extra?: string }) {
  return (
    <Link className="rchip" href={href} title={name}>
      <Avatar name={name} color={color} />
      <span className="t">{name}</span>
      {extra ? <span className="muted">{extra}</span> : null}
    </Link>
  );
}

/** Coloured label. `status` draws the round pill with a dot. */
export function Pill({ children, color, status }: { children: ReactNode; color?: string; status?: boolean }) {
  return (
    <span className={"pill" + (status ? " st" : "")} style={cssVars({ "--pc": color || "var(--fg3)" })}>
      {children}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {children}
    </div>
  );
}

/** Tinted column: a very light background of the colour, a title pill, then white cards. */
export function Board({
  color,
  title,
  count,
  more,
  className,
  children,
}: {
  color: string;
  title: string;
  count?: number;
  more?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const pc = cssVars({ "--pc": color });
  return (
    <section className={"board" + (className ? " " + className : "")} style={pc}>
      <header className="board-h">
        <h2 className="pill st" style={pc}>
          {title}
        </h2>
        {count != null ? <span className="cnt">{count}</span> : null}
        {more}
      </header>
      <div className="board-b">{children}</div>
    </section>
  );
}

/** Page head: big coloured icon, title, description and actions. */
export function PageHead({
  icon,
  color,
  title,
  desc,
  children,
}: {
  icon: string;
  color?: string;
  title: string;
  desc?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="phead">
      <span className="picon" style={cssVars({ "--pc": color || "var(--fg2)" })}>
        <Icon name={icon} />
      </span>
      <div className="phead-t">
        <h1>{title}</h1>
        {desc ? <p className="pdesc">{desc}</p> : null}
      </div>
      {children ? <div className="actions">{children}</div> : null}
    </header>
  );
}

/** Head of a standard page, from its entry in PAGES. */
export function PageHeadFor({ href, desc, children }: { href: string; desc?: ReactNode; children?: ReactNode }) {
  const meta = pageMeta(href);
  return (
    <PageHead icon={meta?.icon ?? "doc"} color={meta?.color} title={meta?.label ?? ""} desc={desc}>
      {children}
    </PageHead>
  );
}

export function Kpi({
  icon,
  color,
  label,
  value,
  detail,
  href,
  small,
}: {
  icon: string;
  color: string;
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  href?: string;
  small?: boolean;
}) {
  const body = (
    <>
      <div className="l">
        <Icon name={icon} /> {label}
      </div>
      <div className={"v" + (small ? " sm" : "")}>{value}</div>
      {detail ? <div className="d">{detail}</div> : null}
    </>
  );
  const style = cssVars({ "--pc": color });
  return href ? (
    <Link className="kpi" href={href} style={style}>
      {body}
    </Link>
  ) : (
    <div className="kpi" style={style}>
      {body}
    </div>
  );
}

export type BarRow = { l: string; v: number; href?: string; display?: string };

/** Horizontal bars, one colour per chart. */
export function HBars({ rows, color = "var(--c1)" }: { rows: BarRow[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  const fill = `color-mix(in srgb, ${color} var(--bar-a), var(--card))`;
  return (
    <div className="hbars">
      {rows.map((r) => {
        const inner = (
          <>
            <span className="hb-l">{r.l}</span>
            <span className="hb-t">
              <span className="hb-f" style={{ width: `${Math.round((r.v / max) * 100)}%`, background: fill }} />
            </span>
            <span className="hb-v">{r.display ?? r.v}</span>
          </>
        );
        return r.href ? (
          <Link key={r.l} className="hb" href={r.href} title={`${r.l} : ${r.display ?? r.v}`}>
            {inner}
          </Link>
        ) : (
          <div key={r.l} className="hb" title={`${r.l} : ${r.display ?? r.v}`}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/** Columns over time (one per day or week), with the value on hover. */
export function Columns({
  points,
  color = "var(--c1)",
  from,
  to,
}: {
  points: Array<{ label: string; value: number }>;
  color?: string;
  from?: string;
  to?: string;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <>
      <div className={"cols" + (points.length > 45 ? " dense" : "")} style={cssVars({ "--pc": color })} role="img" aria-label={points.map((p) => `${p.label} : ${p.value}`).join(", ")}>
        {points.map((p) => (
          <div key={p.label}>
            <i style={{ height: p.value ? `${Math.max((p.value / max) * 100, 3)}%` : 0 }} />
            <span className="tip">
              {p.label} : {p.value}
            </span>
          </div>
        ))}
      </div>
      {from || to ? (
        <div className="cols-x">
          <span>{from}</span>
          <span>{to}</span>
        </div>
      ) : null}
    </>
  );
}

/**
 * Page links: « 1 2 3 … 9 ». `href(n)` builds the address of page n.
 * Shows nothing when everything fits on one page.
 */
export function Pager({
  page,
  total,
  perPage,
  href,
  label = "Pages",
}: {
  page: number;
  total: number;
  perPage: number;
  href: (page: number) => string;
  label?: string;
}) {
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) return null;
  const shown = [...new Set([1, 2, page - 1, page, page + 1, pages - 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label={label}>
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" scroll>
          ← Précédent
        </Link>
      ) : (
        <span className="off">← Précédent</span>
      )}
      {shown.map((n, i) => (
        <span key={n} style={{ display: "contents" }}>
          {i > 0 && n - shown[i - 1] > 1 ? <span className="off">…</span> : null}
          {n === page ? (
            <span className="on" aria-current="page">
              {n}
            </span>
          ) : (
            <Link href={href(n)} aria-label={`Page ${n}`}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} rel="next">
          Suivant →
        </Link>
      ) : (
        <span className="off">Suivant →</span>
      )}
      <span className="sum">
        {(page - 1) * perPage + 1}–{Math.min(page * perPage, total)} sur {total}
      </span>
    </nav>
  );
}

/** The Sésame wordmark, in the colour of the text around it. */
export function CrmLogo({ className }: { className?: string }) {
  return (
    <svg viewBox={logoViewBox} role="img" aria-label="Sésame" className={className}>
      <path d={logoPath} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** "3 clients", "1 client". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
