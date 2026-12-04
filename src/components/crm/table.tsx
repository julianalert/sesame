"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { norm } from "@/lib/crm/text";
import { Avatar, Icon, Pill } from "./ui";

export type Cell = {
  text: string;
  /** What the column sorts on, when the text does not sort well (dates, numbers). */
  sort?: string | number;
  /** Shown as a label. */
  pill?: { color?: string; status?: boolean };
  /** First column: initials tile in this colour. */
  avatar?: string;
  /** Second line, smaller. */
  sub?: string;
  /** "late", "today", "faint"… */
  cls?: string;
};
export type Column = { key: string; label: string; icon?: string; num?: boolean };
export type Row = { id: string; href: string; cells: Record<string, Cell> };
export type Filter = { key: string; label: string; icon?: string };

/**
 * A list of records as a table: search, filters on some columns, sorting by
 * clicking a header. The whole row opens the record.
 */
export function DataTable({
  columns,
  rows,
  filters = [],
  searchLabel = "Rechercher…",
  empty,
  actions,
  noun,
}: {
  columns: Column[];
  rows: Row[];
  filters?: Filter[];
  searchLabel?: string;
  empty: ReactNode;
  actions?: ReactNode;
  /** ["client", "clients"], for the count under the table. */
  noun: [string, string];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; desc: boolean } | null>(null);

  const choices = useMemo(
    () => Object.fromEntries(filters.map((f) => [f.key, [...new Set(rows.map((r) => r.cells[f.key]?.text).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"))])),
    [filters, rows],
  );
  const shown = useMemo(() => {
    const nq = norm(q.trim());
    let list = rows.filter(
      (row) =>
        (!nq || norm(Object.values(row.cells).map((c) => `${c.text} ${c.sub ?? ""}`).join(" ")).includes(nq)) &&
        filters.every((f) => !picked[f.key] || row.cells[f.key]?.text === picked[f.key]),
    );
    if (sort) {
      const value = (row: Row) => row.cells[sort.key]?.sort ?? row.cells[sort.key]?.text ?? "";
      list = [...list].sort((a, b) => {
        const [x, y] = [value(a), value(b)];
        const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true });
        return sort.desc ? -order : order;
      });
    }
    return list;
  }, [rows, q, picked, sort, filters]);
  const filtered = Boolean(q.trim()) || Object.values(picked).some(Boolean);

  return (
    <>
      <div className="viewbar">
        <div className="vtabs">
          <span className="vtab on">
            <Icon name="table" /> Tableau
          </span>
        </div>
        <div className="tools">
          <label className="tsearch">
            <Icon name="search" />
            <input type="search" placeholder={searchLabel} aria-label={searchLabel} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {actions}
        </div>
      </div>
      {filters.length ? (
        <div className="filters">
          <Icon name="filter" />
          {filters.map((f) => (
            <label key={f.key} className={"fpill" + (picked[f.key] ? " on" : "")}>
              {f.icon ? <Icon name={f.icon} /> : null}
              {picked[f.key] ? (
                <>
                  {f.label} : <b>{picked[f.key]}</b>
                </>
              ) : (
                f.label
              )}
              <Icon name="chevron-down" />
              <select aria-label={f.label} value={picked[f.key] ?? ""} onChange={(e) => setPicked((p) => ({ ...p, [f.key]: e.target.value }))}>
                <option value="">Tous</option>
                {choices[f.key].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {filtered ? (
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                setQ("");
                setPicked({});
              }}
            >
              Effacer les filtres
            </button>
          ) : null}
        </div>
      ) : null}
      {shown.length ? (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={(c.num ? "num " : "") + (sort?.key === c.key ? (sort.desc ? "sd" : "s") : "")}
                    aria-sort={sort?.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined}
                    onClick={() => setSort((s) => (s?.key === c.key ? (s.desc ? null : { key: c.key, desc: true }) : { key: c.key, desc: false }))}
                  >
                    <span className="thc">
                      {c.icon ? <Icon name={c.icon} /> : null}
                      {c.label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id} onClick={() => router.push(row.href)}>
                  {columns.map((c, i) => {
                    const cell = row.cells[c.key];
                    if (!cell?.text) {
                      return (
                        <td key={c.key} className={c.num ? "num" : undefined}>
                          <span className="faint">–</span>
                        </td>
                      );
                    }
                    return (
                      <td key={c.key} className={c.num ? "num" : undefined} title={cell.pill ? undefined : cell.text}>
                        {i === 0 ? (
                          <a className="cell-name" href={row.href} onClick={(e) => e.preventDefault()}>
                            {cell.avatar ? <Avatar name={cell.text} color={cell.avatar} /> : null}
                            <span>{cell.text}</span>
                          </a>
                        ) : cell.pill ? (
                          <Pill color={cell.pill.color} status={cell.pill.status}>
                            {cell.text}
                          </Pill>
                        ) : (
                          <span className={cell.cls}>{cell.text}</span>
                        )}
                        {cell.sub ? <span className="sub">{cell.sub}</span> : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tbl-wrap">{filtered ? <div className="empty"><b>Aucun résultat</b>Changez la recherche ou les filtres.</div> : empty}</div>
      )}
      <div className="tbl-foot">
        <span>
          <span className="cl">Nombre</span>
          <b>{shown.length}</b> {shown.length === 1 ? noun[0] : noun[1]}
          {filtered ? ` sur ${rows.length}` : ""}
        </span>
      </div>
    </>
  );
}
