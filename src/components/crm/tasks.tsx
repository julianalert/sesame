"use client";

import { useOptimistic, useState, useTransition } from "react";
import { daysFromToday, formatRelativeDay, todayIso } from "@/i18n/format";
import { addTask, deleteTask, setTaskDone } from "@/lib/actions/crm";
import type { Task } from "@/lib/types";
import { Board, Chip, Empty, Icon } from "./ui";
import { useAct, useToast } from "./workspace";

/** The record a task is about. */
export type TaskLink = { href: string; name: string; color: string };
export type TaskLinks = Record<string, TaskLink>;

const GROUP_COLOR: Record<string, string> = {
  "En retard": "var(--crit)",
  "Aujourd'hui": "var(--c1)",
  "7 prochains jours": "var(--c4)",
  "Plus tard": "var(--c7)",
  "Sans date": "var(--fg3)",
  Terminées: "var(--c3)",
};

export function TaskRow({ task, link }: { task: Task; link?: TaskLink | null }) {
  const toast = useToast();
  const [, start] = useTransition();
  const [done, setDone] = useOptimistic(task.done);
  const today = todayIso();
  const cls = done || !task.due ? "" : task.due < today ? "late" : task.due === today ? "today" : "";
  const late = task.due && task.due < today && !done;
  return (
    <div className={"trow" + (done ? " done" : "")}>
      <input
        type="checkbox"
        checked={done}
        aria-label={`Terminer : ${task.title}`}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setDone(next);
            const result = await setTaskDone(task.id, next);
            if (result.error) toast(result.error);
          });
        }}
      />
      <div className="tt">
        <span className="t">{task.title}</span>
        <div className="m">
          {link ? <Chip href={link.href} name={link.name} color={link.color} /> : null}
          <span className={cls}>
            {!task.due ? "Sans date" : late ? `en retard de ${-daysFromToday(task.due, today)} j` : formatRelativeDay(task.due, today)}
          </span>
        </div>
      </div>
      <button
        type="button"
        className="x ibtn sm"
        title="Supprimer"
        aria-label={`Supprimer la tâche : ${task.title}`}
        onClick={() =>
          start(async () => {
            const result = await deleteTask(task.id);
            toast(result.error ?? "Tâche supprimée.");
          })
        }
      >
        <Icon name="x" />
      </button>
    </div>
  );
}

/** One line to add a task, optionally tied to a record. */
export function TaskComposer({
  clients,
  clientId,
  leadId,
  compact,
}: {
  /** Choices of the "client" menu; leave out when the task is tied to a record already. */
  clients?: Array<{ id: string; name: string }>;
  clientId?: string;
  leadId?: string;
  compact?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(todayIso());
  const [client, setClient] = useState("");
  const [run, pending] = useAct();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return;
    run(() => addTask({ title: value, due: due || null, clientId: clientId ?? (client || null), leadId: leadId ?? null }), {
      done: "Tâche ajoutée.",
      then: () => setTitle(""),
    });
  };
  return (
    <form className="composer-bar" onSubmit={submit} style={compact ? { marginTop: 8 } : undefined}>
      <Icon name="plus" />
      <input
        className="title"
        placeholder={compact ? "Nouvelle tâche…" : "Nouvelle tâche… (Entrée pour ajouter)"}
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Nouvelle tâche"
      />
      <input className="in" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Échéance" />
      {clients ? (
        <select className="in" style={{ maxWidth: 220 }} value={client} onChange={(e) => setClient(e.target.value)} aria-label="Client lié">
          <option value="">Sans client lié</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      ) : null}
      <button className="btn primary" type="submit" disabled={pending}>
        Ajouter
      </button>
    </form>
  );
}

type Filter = "open" | "late" | "today" | "upcoming" | "done";
const SEGMENTS: Array<[Filter, string]> = [
  ["open", "Ouvertes"],
  ["late", "En retard"],
  ["today", "Aujourd'hui"],
  ["upcoming", "À venir"],
  ["done", "Terminées"],
];

export function TasksView({ tasks, links, clients }: { tasks: Task[]; links: TaskLinks; clients: Array<{ id: string; name: string }> }) {
  const [filter, setFilter] = useState<Filter>("open");
  const [groupBy, setGroupBy] = useState<"due" | "client">("due");
  const today = todayIso();

  const is: Record<Filter, (t: Task) => boolean> = {
    open: (t) => !t.done,
    late: (t) => !t.done && Boolean(t.due) && t.due! < today,
    today: (t) => !t.done && t.due === today,
    upcoming: (t) => !t.done && Boolean(t.due) && t.due! > today,
    done: (t) => t.done,
  };
  const shown = tasks
    .filter(is[filter])
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.created_at.localeCompare(b.created_at));

  const groups: Array<{ key: string; label: string; color: string; items: Task[] }> = [];
  for (const task of shown) {
    const link = links[task.id];
    const key =
      groupBy === "client"
        ? (link?.name ?? "")
        : task.done
          ? "Terminées"
          : !task.due
            ? "Sans date"
            : task.due < today
              ? "En retard"
              : task.due === today
                ? "Aujourd'hui"
                : daysFromToday(task.due, today) <= 7
                  ? "7 prochains jours"
                  : "Plus tard";
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        label: groupBy === "client" ? key || "Sans fiche liée" : key,
        color: groupBy === "client" ? (link?.color ?? "var(--fg3)") : (GROUP_COLOR[key] ?? "var(--fg3)"),
        items: [],
      };
      groups.push(group);
    }
    group.items.push(task);
  }
  if (groupBy === "client") groups.sort((a, b) => (a.key ? 0 : 1) - (b.key ? 0 : 1) || a.label.localeCompare(b.label, "fr"));

  return (
    <>
      <TaskComposer clients={clients} />
      <div className="viewbar">
        <div className="vtabs" role="group" aria-label="Filtre">
          {SEGMENTS.map(([key, label]) => (
            <button type="button" key={key} className={"vtab" + (filter === key ? " on" : "")} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label} <span className="n">{tasks.filter(is[key]).length}</span>
            </button>
          ))}
        </div>
        <div className="vtabs tasks-group" role="group" aria-label="Regrouper">
          <button type="button" className={"vtab" + (groupBy === "due" ? " on" : "")} aria-pressed={groupBy === "due"} onClick={() => setGroupBy("due")}>
            <Icon name="calendar" /> Par échéance
          </button>
          <button type="button" className={"vtab" + (groupBy === "client" ? " on" : "")} aria-pressed={groupBy === "client"} onClick={() => setGroupBy("client")}>
            <Icon name="user" /> Par fiche
          </button>
        </div>
      </div>
      {groups.length ? (
        <div className="boards">
          {groups.map((group) => (
            <Board key={group.key || "none"} color={group.color} title={group.label} count={group.items.length}>
              {group.items.map((task) => (
                <TaskRow key={task.id} task={task} link={groupBy === "client" ? null : links[task.id]} />
              ))}
            </Board>
          ))}
        </div>
      ) : (
        <Empty title="Aucune tâche dans cette vue">Ajoutez une tâche ci-dessus ou changez de filtre.</Empty>
      )}
    </>
  );
}
