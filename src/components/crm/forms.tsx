"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { createClientRecord, createHelper, planVisits, type ActionResult } from "@/lib/actions/crm";
import type { Option } from "@/lib/crm/labels";
import { clientPath, helperPath } from "@/lib/crm/paths";
import { Icon, cssVars, pageMeta } from "./ui";
import { Modal, useAct } from "./workspace";

/** Property line of a creation window: type icon, label, field. */
function Row({ label, icon = "text", children }: { label: string; icon?: string; children: ReactNode }) {
  return (
    <div className="mrow">
      <label>
        <Icon name={icon} />
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({ name, options, none, defaultValue }: { name: string; options: Option[]; none?: string; defaultValue?: string }) {
  return (
    <select className="in" name={name} defaultValue={defaultValue ?? ""}>
      {none !== undefined ? <option value="">{none}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** A creation window: collects the named fields and hands them to `submit`. */
function RecordModal({
  page,
  title,
  submitLabel,
  submit,
  done,
  then,
  onClose,
  children,
}: {
  page: string;
  title: string;
  submitLabel: string;
  submit: (values: Record<string, string>) => Promise<ActionResult>;
  done: string;
  then?: (result: ActionResult) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [run, pending] = useAct();
  const meta = pageMeta(page);
  return (
    <Modal title={title} icon={meta ? <Icon name={meta.icon} /> : null} iconStyle={meta ? cssVars({ "--ic": meta.color }) : undefined} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values: Record<string, string> = {};
          for (const [key, value] of new FormData(e.currentTarget).entries()) values[key] = String(value).trim();
          run(() => submit(values), {
            done,
            then: (result) => {
              onClose();
              then?.(result);
            },
          });
        }}
      >
        {children}
        <div className="mf">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn primary" disabled={pending}>
            {pending ? "Enregistrement…" : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export type ClientChoices = { offers: Option[]; plans: Option[]; frequencies: Option[]; helpers: Option[] };

export function NewClientButton({ choices, label = "Nouveau client", primary = true }: { choices: ClientChoices; label?: string; primary?: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button type="button" className={"btn" + (primary ? " primary" : "")} onClick={() => setOpen(true)}>
        <Icon name="plus" /> {label}
      </button>
      {open ? (
        <RecordModal
          page="/clients"
          title="Nouveau client"
          submitLabel="Créer la fiche"
          submit={createClientRecord}
          done="Client créé."
          then={(result) => result.id && router.push(clientPath(result.id))}
          onClose={() => setOpen(false)}
        >
          <input className="mtitle" name="full_name" placeholder="Nom du client" required autoFocus aria-label="Nom du client" />
          <div className="mb">
            <Row label="Téléphone" icon="phone">
              <input className="in" name="phone" type="tel" placeholder="Vide" />
            </Row>
            <Row label="E-mail" icon="at">
              <input className="in" name="email" type="email" placeholder="Ouvre l'espace client" />
            </Row>
            <Row label="Adresse" icon="pin">
              <input className="in" name="address" placeholder="Vide" />
            </Row>
            <Row label="Offre" icon="select">
              <Select name="offer" options={choices.offers} none="À définir" />
            </Row>
            <Row label="Formule" icon="repeat">
              <Select name="plan" options={choices.plans} defaultValue="discovery" />
            </Row>
            <Row label="Rythme" icon="clock">
              <Select name="frequency" options={choices.frequencies} none="À définir" />
            </Row>
            <Row label="Intervenant attitré" icon="team">
              <Select name="companion_id" options={choices.helpers} none="À définir" />
            </Row>
          </div>
        </RecordModal>
      ) : null}
    </>
  );
}

export function NewHelperButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button type="button" className="btn primary" onClick={() => setOpen(true)}>
        <Icon name="plus" /> Nouvel intervenant
      </button>
      {open ? (
        <RecordModal
          page="/intervenants"
          title="Nouvel intervenant"
          submitLabel="Créer la fiche"
          submit={createHelper}
          done="Intervenant créé."
          then={(result) => result.id && router.push(helperPath(result.id))}
          onClose={() => setOpen(false)}
        >
          <input className="mtitle" name="full_name" placeholder="Prénom et nom" required autoFocus aria-label="Prénom et nom" />
          <div className="mb">
            <Row label="E-mail" icon="at">
              <input className="in" name="email" type="email" placeholder="Son adresse de connexion" />
            </Row>
            <Row label="Téléphone" icon="phone">
              <input className="in" name="phone" type="tel" placeholder="Vide" />
            </Row>
            <Row label="Présentation" icon="text">
              <input className="in" name="bio" placeholder="Quelques mots, lus par le client" />
            </Row>
            <p className="faint small" style={{ padding: "8px 6px 0", lineHeight: 1.5 }}>
              Avec son e-mail, l&apos;intervenant se connecte à cet espace : il y voit ses interventions, ses clients, et y écrit ses rapports.
            </p>
          </div>
        </RecordModal>
      ) : null}
    </>
  );
}

export type VisitChoices = {
  clients: Array<{ id: string; name: string; helperId: string | null; minutes: number }>;
  helpers: Option[];
  /** `datetime-local` value proposed for a new visit (tomorrow, 10:00). */
  defaultStart: string;
};

export function PlanVisitButton({
  choices,
  clientId,
  label = "Planifier",
  primary = true,
  small,
}: {
  choices: VisitChoices;
  /** Set on a client's page: the client is not asked. */
  clientId?: string;
  label?: string;
  primary?: boolean;
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [client, setClient] = useState(clientId ?? "");
  const [repeat, setRepeat] = useState("1");
  const chosen = choices.clients.find((c) => c.id === client);
  return (
    <>
      <button type="button" className={"btn" + (primary ? " primary" : "") + (small ? " sm" : "")} onClick={() => setOpen(true)}>
        <Icon name="plus" /> {label}
      </button>
      {open ? (
        <RecordModal
          page="/planning"
          title="Planifier une intervention"
          submitLabel={Number(repeat) > 1 ? `Planifier ${repeat} interventions` : "Planifier"}
          submit={(v) =>
            planVisits({
              clientId: v.client_id,
              companionId: v.companion_id || null,
              startsAt: v.starts_at,
              minutes: Number(v.minutes),
              activity: v.activity,
              place: v.place,
              weeks: Number(v.weeks),
            })
          }
          done={Number(repeat) > 1 ? "Interventions planifiées." : "Intervention planifiée."}
          onClose={() => setOpen(false)}
        >
          <div className="mb" style={{ paddingTop: 12 }}>
            <Row label="Client" icon="user">
              {clientId ? (
                <>
                  <input type="hidden" name="client_id" value={clientId} />
                  <span className="in" style={{ display: "flex", alignItems: "center" }}>
                    {chosen?.name}
                  </span>
                </>
              ) : (
                <select className="in" name="client_id" required value={client} onChange={(e) => setClient(e.target.value)} autoFocus>
                  <option value="">Choisir…</option>
                  {choices.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </Row>
            {/* `key`: the proposals follow the chosen client. */}
            <Row label="Intervenant" icon="team">
              <Select key={client} name="companion_id" options={choices.helpers} none="À attribuer" defaultValue={chosen?.helperId ?? ""} />
            </Row>
            <Row label="Date et heure" icon="calendar">
              <input className="in" name="starts_at" type="datetime-local" required defaultValue={choices.defaultStart} />
            </Row>
            <Row label="Durée (minutes)" icon="clock">
              <input key={client} className="in" name="minutes" type="number" min={15} max={720} step={15} required defaultValue={chosen?.minutes ?? 120} />
            </Row>
            <Row label="Prestation" icon="text">
              <input className="in" name="activity" placeholder="Ménage, courses, compagnie…" />
            </Row>
            <Row label="Lieu" icon="pin">
              <input className="in" name="place" placeholder="Au domicile, sauf indication" />
            </Row>
            <Row label="Répéter" icon="repeat">
              <select className="in" name="weeks" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
                <option value="1">Une seule fois</option>
                <option value="4">Chaque semaine, 4 semaines</option>
                <option value="8">Chaque semaine, 8 semaines</option>
                <option value="12">Chaque semaine, 12 semaines</option>
              </select>
            </Row>
          </div>
        </RecordModal>
      ) : null}
    </>
  );
}
