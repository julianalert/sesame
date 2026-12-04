"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { setDemoRole, signOutCrm } from "@/lib/actions/crm";
import { crm } from "@/lib/crm/paths";
import { norm } from "@/lib/crm/text";
import { Avatar, CrmLogo, Icon, PAGES, cssVars, pageMeta } from "./ui";
import { useWorkspace } from "./workspace";

/**
 * The path as the address bar shows it. Off the admin host (a preview
 * deployment, a rewrite), the pages answer under /admin: that prefix is not
 * part of the links.
 */
export function useCrmPath() {
  return usePathname().replace(/^\/admin(?=\/|$)/, "") || "/";
}

function Item({ href, label, right }: { href: string; label?: string; right?: ReactNode }) {
  const path = useCrmPath();
  const { setNavOpen } = useWorkspace();
  const meta = pageMeta(href);
  if (!meta) return null;
  const on = href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={"nav-i" + (on ? " on" : "")}
      aria-current={on ? "page" : undefined}
      onClick={() => setNavOpen(false)}
      style={cssVars({ "--ic": meta.color })}
    >
      <Icon name={meta.icon} />
      <span className="l">{label ?? meta.label}</span>
      {right}
    </Link>
  );
}

export function Sidebar() {
  const { user, counts, demo, setNavOpen, setSearchOpen } = useWorkspace();
  return (
    <aside className="sidebar">
      <div className="ws">
        <CrmLogo className="ws-logo" />
        <span className="ws-tag">{user.isStaff ? "Admin" : "Équipe"}</span>
      </div>
      <nav className="nav" aria-label="Navigation principale">
        <button
          type="button"
          className="nav-i"
          onClick={() => {
            setNavOpen(false);
            setSearchOpen(true);
          }}
        >
          <Icon name="search" />
          <span className="l">Rechercher</span>
          <kbd title="Ctrl + K sous Windows">⌘K</kbd>
        </button>
        {user.isStaff ? (
          <>
            <Item href={crm.home} />
            <Item href={crm.alerts} right={counts.alerts ? <span className="badge">{counts.alerts}</span> : null} />
            <Item href={crm.tasks} right={<span className="cnt">{counts.tasks}</span>} />
            <Item href={crm.planning} />
            <Item href={crm.reports} />
            <div className="nav-h">Fiches</div>
            <Item href={crm.leads} right={counts.leads ? <span className="badge">{counts.leads}</span> : null} />
            <Item href={crm.clients} right={<span className="cnt">{counts.clients}</span>} />
            <Item href={crm.helpers} right={<span className="cnt">{counts.helpers}</span>} />
            <div className="nav-h">Pilotage</div>
            <Item href={crm.stats} />
            <Item href={crm.audience} />
            <Item href={crm.team} />
          </>
        ) : (
          <>
            <Item href={crm.home} label="Ma journée" />
            <Item href={crm.reports} label="Mes rapports" />
            <Item href={crm.clients} label="Mes clients" right={<span className="cnt">{counts.clients}</span>} />
          </>
        )}
      </nav>
      <div className="sb-foot">
        {demo ? (
          <div className="demo-bar">
            <span>
              <b>Mode démo.</b> Données d&apos;exemple, rien n&apos;est enregistré.
            </span>
            <div className="demo-sw">
              {(["admin", "helper"] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  className={"btn sm" + (demo === role ? " primary" : "")}
                  onClick={async () => {
                    await setDemoRole(role);
                    window.location.assign(crm.home);
                  }}
                >
                  {role === "admin" ? "Vue admin" : "Vue intervenant"}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="sb-user">
          <Avatar name={user.name} color="var(--c7)" round />
          <span className="n" title={user.name}>
            {user.name}
          </span>
          <SignOutButton className="ibtn sm" label="Se déconnecter">
            <Icon name="logout" />
          </SignOutButton>
        </div>
        <p className="sb-note">
          {user.isStaff
            ? "Espace réservé à l'équipe Sésame. Les rapports publiés sont visibles par les clients."
            : "Vos rapports publiés sont lus par vos clients et par l'équipe."}
        </p>
      </div>
    </aside>
  );
}

/** Top bar: breadcrumb with page icons, quick search. */
export function Topbar({
  title,
  crumbs,
  avatar,
}: {
  title: string;
  crumbs?: Array<{ href: string; label?: string }>;
  avatar?: { name: string; color?: string };
}) {
  const { navOpen, setNavOpen, setSearchOpen } = useWorkspace();
  const meta = PAGES.find((p) => p.label === title);
  return (
    <header className="top">
      <button type="button" className="ibtn menu-btn" aria-label="Menu" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
        <Icon name="menu" />
      </button>
      <nav className="crumbs" aria-label="Fil d'Ariane">
        {crumbs?.map((c) => {
          const m = pageMeta(c.href);
          return (
            <Fragment key={c.href}>
              <Link className="crumb" href={c.href} style={m ? cssVars({ "--ic": m.color }) : undefined}>
                {m ? <Icon name={m.icon} /> : null}
                <span>{c.label ?? m?.label}</span>
              </Link>
              <span className="sep">/</span>
            </Fragment>
          );
        })}
        <span className="crumb cur" aria-current="page" style={meta ? cssVars({ "--ic": meta.color }) : undefined}>
          {avatar ? <Avatar name={avatar.name} color={avatar.color} /> : meta ? <Icon name={meta.icon} /> : null}
          <span>{title}</span>
        </span>
      </nav>
      <div className="top-right">
        <button type="button" className="tbtn" onClick={() => setSearchOpen(true)} title="Rechercher (⌘K / Ctrl+K)">
          <Icon name="search" />
          <span className="lbl">Rechercher</span>
          <kbd>⌘K</kbd>
        </button>
      </div>
    </header>
  );
}

type Found = { key: string; href: string; name: string; kind: string; section: "Pages" | "Fiches"; icon?: string; color: string };

/** Quick search (⌘K / Ctrl+K). */
export function SearchDialog() {
  const { searchOpen, setSearchOpen } = useWorkspace();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);
  return searchOpen ? <QuickFind onClose={() => setSearchOpen(false)} /> : null;
}

function QuickFind({ onClose }: { onClose: () => void }) {
  const { index, user } = useWorkspace();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const nq = norm(q.trim());

  const items = useMemo<Found[]>(() => {
    const pages: Found[] = PAGES.filter((p) => (user.isStaff || !p.staff) && (!nq || norm(p.label).includes(nq))).map((p) => ({
      key: p.href,
      href: p.href,
      name: p.label,
      kind: "Page",
      section: "Pages",
      icon: p.icon,
      color: p.color,
    }));
    if (nq.length < 2) return pages;
    const records: Found[] = index
      .map((e) => ({ e, score: e.blob.includes(nq) ? (norm(e.name).includes(nq) ? 2 : 1) : 0 }))
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map(({ e }) => ({ key: e.key, href: e.href, name: e.name, kind: e.kind, section: "Fiches", color: e.color }));
    return [...pages.slice(0, 3), ...records];
  }, [index, nq, user.isStaff]);

  useEffect(() => {
    list.current?.querySelector(".qf-item.on")?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const go = (item: Found | undefined) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  let lastSection = "";
  return (
    <div className="qf-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="qf" role="dialog" aria-modal="true" aria-label="Recherche">
        <div className="qf-in">
          <Icon name="search" />
          <input
            autoFocus
            placeholder={user.isStaff ? "Rechercher un client, une demande, un intervenant, une page…" : "Rechercher un client, une page…"}
            value={q}
            autoComplete="off"
            aria-label="Recherche"
            role="combobox"
            aria-expanded="true"
            aria-controls="qf-list"
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(items.length - 1, s + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === "Enter") go(items[sel]);
            }}
          />
        </div>
        <div className="qf-list" id="qf-list" role="listbox" ref={list}>
          {items.length ? (
            items.map((item, i) => {
              const head =
                item.section !== lastSection ? <div className="qf-sec">{nq.length >= 2 ? item.section : "Aller à"}</div> : null;
              lastSection = item.section;
              return (
                <div key={item.key}>
                  {head}
                  <div
                    className={"qf-item" + (i === sel ? " on" : "")}
                    role="option"
                    aria-selected={i === sel}
                    onMouseMove={() => setSel(i)}
                    onMouseDown={() => go(item)}
                  >
                    {item.icon ? (
                      <span className="qf-ic" style={cssVars({ "--pc": item.color })}>
                        <Icon name={item.icon} />
                      </span>
                    ) : (
                      <Avatar name={item.name} color={item.color} />
                    )}
                    <span className="n">{item.name}</span>
                    <span className="k">{item.kind}</span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="qf-none">Aucun résultat pour « {q} »</div>
          )}
        </div>
        <div className="qf-foot">
          <span>↑↓ naviguer</span>
          <span>↵ ouvrir</span>
          <span>Échap fermer</span>
        </div>
      </div>
    </div>
  );
}

/** Signs out, then loads the sign-in page (a full load: the session cookies changed). */
export function SignOutButton({ className, label, children }: { className: string; label?: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      title={label}
      aria-label={label}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signOutCrm();
        window.location.assign(crm.login);
      }}
    >
      {children}
    </button>
  );
}
