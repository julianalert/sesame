"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { addNote, closeRequest, convertLead, setLeadStatus, setStaff } from "@/lib/actions/crm";
import type { Option } from "@/lib/crm/labels";
import { clientPath, leadPath } from "@/lib/crm/paths";
import type { NoteTarget } from "@/lib/crm/store";
import type { LeadStatus } from "@/lib/types";
import { Icon, Pill, cssVars } from "./ui";
import { ConfirmModal, useAct, useToast } from "./workspace";

export type LeadCard = {
  id: string;
  name: string;
  status: LeadStatus;
  /** "il y a 3 j". */
  age: string;
  offer: string;
  zone: string;
  phone: string;
  late: boolean;
};

/** Requests as columns, one per status: drag a card, or use its menu. */
export function LeadBoard({ leads, statuses }: { leads: LeadCard[]; statuses: Option[] }) {
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const [over, setOver] = useState<string | null>(null);
  const [items, setStatus] = useOptimistic(leads, (state, change: { id: string; status: LeadStatus }) =>
    state.map((l) => (l.id === change.id ? { ...l, status: change.status } : l)),
  );

  const move = (lead: LeadCard, status: LeadStatus) => {
    if (lead.status === status) return;
    start(async () => {
      setStatus({ id: lead.id, status });
      const result = await setLeadStatus(lead.id, status);
      toast(result.error ?? `${lead.name} → ${statuses.find((s) => s.value === status)?.label}`);
    });
  };

  return (
    <div className="kb">
      {statuses.map((column) => {
        const cards = items.filter((l) => l.status === column.value);
        return (
          <div
            key={column.value}
            className={"kcol" + (over === column.value ? " over" : "")}
            style={cssVars({ "--pc": column.color ?? "var(--fg3)" })}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(column.value);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const lead = items.find((l) => l.id === e.dataTransfer.getData("text/plain"));
              if (lead) move(lead, column.value as LeadStatus);
            }}
          >
            <h3>
              <Pill color={column.color} status>
                {column.label}
              </Pill>
              <span className="cnt">{cards.length}</span>
            </h3>
            {cards.map((lead) => (
              <div
                key={lead.id}
                className="kcard"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", lead.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).tagName !== "SELECT") router.push(leadPath(lead.id));
                }}
              >
                <b>{lead.name}</b>
                <div className="km">
                  <span>
                    <Icon name="select" />
                    {lead.offer}
                  </span>
                  <span>
                    <Icon name="pin" />
                    {lead.zone}
                  </span>
                  <span>
                    <Icon name="phone" />
                    {lead.phone}
                  </span>
                  <span className={lead.late ? "late" : undefined}>
                    <Icon name="clock" />
                    Reçue {lead.age}
                  </span>
                </div>
                <select value={lead.status} aria-label="Statut" onClick={(e) => e.stopPropagation()} onChange={(e) => move(lead, e.target.value as LeadStatus)}>
                  {statuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Status of a request, changed in place on its page. */
export function LeadStatusSelect({ id, status, statuses }: { id: string; status: LeadStatus; statuses: Option[] }) {
  const [run, pending] = useAct();
  const current = statuses.find((s) => s.value === status);
  return (
    <div className="selv" style={{ display: "inline-flex" }}>
      <Pill color={current?.color} status>
        {current?.label}
      </Pill>
      <select
        aria-label="Statut de la demande"
        value={status}
        disabled={pending}
        onChange={(e) => run(() => setLeadStatus(id, e.target.value as LeadStatus), { done: "Statut mis à jour." })}
      >
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ConvertLeadButton({ id }: { id: string }) {
  const router = useRouter();
  const [run, pending] = useAct();
  return (
    <button
      type="button"
      className="btn primary"
      disabled={pending}
      onClick={() => run(() => convertLead(id), { done: "Fiche client créée.", then: (result) => result.id && router.push(clientPath(result.id)) })}
    >
      <Icon name="user" /> {pending ? "Création…" : "Créer la fiche client"}
    </button>
  );
}

/** Internal note on a client or a request. */
export function NoteComposer({ target }: { target: NoteTarget }) {
  const [text, setText] = useState("");
  const [run, pending] = useAct();
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body) return;
    run(() => addNote(target, body), { done: "Note ajoutée.", then: () => setText("") });
  };
  return (
    <form className="composer" onSubmit={submit}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Appel, impression, prochaine étape…"
        aria-label="Nouvelle note interne"
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
        }}
      />
      <div className="composer-f">
        <span className="faint small">Visible par l&apos;équipe seulement · ⌘ / Ctrl + Entrée</span>
        <button className="btn primary sm" type="submit" disabled={pending || !text.trim()}>
          Noter
        </button>
      </div>
    </form>
  );
}

export function CloseRequestButton({ id }: { id: string }) {
  const [run, pending] = useAct();
  return (
    <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => closeRequest(id), { done: "Demande traitée." })}>
      <Icon name="tick" /> Traitée
    </button>
  );
}

/** Give or take away the administrator role, by e-mail. */
export function AdminForm() {
  const [address, setAddress] = useState("");
  const [run, pending] = useAct();
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setStaff(address, true), { done: "Administrateur ajouté.", then: () => setAddress("") });
      }}
    >
      <input className="in" type="email" required placeholder="prenom@exemple.fr" aria-label="E-mail du nouvel administrateur" value={address} onChange={(e) => setAddress(e.target.value)} />
      <button type="submit" className="btn primary" disabled={pending}>
        <Icon name="plus" /> Ajouter
      </button>
    </form>
  );
}

export function RemoveAdminButton({ address }: { address: string }) {
  const [run, pending] = useAct();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <button type="button" className="btn sm ghost danger" disabled={pending} onClick={() => setConfirm(true)}>
        Retirer
      </button>
      {confirm ? (
        <ConfirmModal
          question={`Retirer l'accès administrateur de ${address} ?`}
          confirmLabel="Retirer"
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            run(() => setStaff(address, false), { done: "Accès retiré." });
          }}
        />
      ) : null}
    </>
  );
}
