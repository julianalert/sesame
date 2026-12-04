"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteReport, handleAttention, saveReport } from "@/lib/actions/crm";
import type { Option } from "@/lib/crm/labels";
import { crm, reportPath } from "@/lib/crm/paths";
import { Avatar, Icon, KIND_COLOR } from "./ui";
import { ConfirmModal, useAct } from "./workspace";

/** Buttons under a report: handle the flagged point, edit, delete. */
export function ReportActions({
  id,
  canEdit,
  canHandle,
  canDelete,
  afterDelete,
}: {
  id: string;
  canEdit: boolean;
  /** Staff, on a report whose flagged point is still open. */
  canHandle: boolean;
  canDelete: boolean;
  /** Where to go once deleted (the report's own page disappears). */
  afterDelete?: string;
}) {
  const router = useRouter();
  const [run, pending] = useAct();
  const [confirm, setConfirm] = useState(false);
  if (!canEdit && !canHandle && !canDelete) return null;
  return (
    <>
      {canHandle ? (
        <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => handleAttention(id), { done: "Point d'attention traité." })}>
          <Icon name="tick" /> Marquer comme traité
        </button>
      ) : null}
      {canEdit ? (
        <Link className="btn sm ghost" href={`${reportPath(id)}?modifier=1`}>
          <Icon name="edit" /> Modifier
        </Link>
      ) : null}
      {canDelete ? (
        <button type="button" className="btn sm ghost danger" disabled={pending} onClick={() => setConfirm(true)}>
          <Icon name="trash" /> Supprimer
        </button>
      ) : null}
      {confirm ? (
        <ConfirmModal
          question="Supprimer ce rapport ? Le client ne le verra plus dans son espace."
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            run(() => deleteReport(id), { done: "Rapport supprimé.", then: () => afterDelete && router.push(afterDelete) });
          }}
        />
      ) : null}
    </>
  );
}

export type ReportDraft = {
  id: string | null;
  clientId: string | null;
  encounterId: string | null;
  companionId: string | null;
  visitDate: string;
  durationMinutes: number | null;
  services: string[];
  mood: string | null;
  summary: string;
  internalNote: string;
  needsAttention: boolean;
  published: boolean;
};

/**
 * The report a helper writes after a visit. Written to be filled on a phone,
 * standing in the stairwell: one big text, a few things to tick.
 */
export function ReportForm({
  draft,
  context,
  clients,
  helpers,
  services,
  moods,
  backTo,
}: {
  draft: ReportDraft;
  /** The visit or client the report is about, when it is known. */
  context: { name: string; detail: string } | null;
  /** Choices when the client is not known yet. */
  clients: Array<{ id: string; name: string }>;
  /** Staff only: who made the visit. */
  helpers: Option[] | null;
  services: Array<{ slug: string; name: string }>;
  moods: Option[];
  backTo: string;
}) {
  const router = useRouter();
  const [run, pending] = useAct();
  const [form, setForm] = useState(draft);
  const set = <K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggle = (slug: string) =>
    set("services", form.services.includes(slug) ? form.services.filter((s) => s !== slug) : [...form.services, slug]);

  const send = (publish: boolean) => {
    run(
      () =>
        saveReport({
          id: form.id,
          clientId: form.clientId,
          encounterId: form.encounterId,
          companionId: form.companionId,
          visitDate: form.visitDate,
          durationMinutes: form.durationMinutes,
          services: form.services,
          mood: form.mood,
          summary: form.summary,
          internalNote: form.internalNote,
          needsAttention: form.needsAttention,
          publish,
        }),
      {
        done: publish ? "Rapport publié : le client peut le lire." : "Brouillon enregistré.",
        then: (result) => router.push(result.id ? reportPath(result.id) : form.id ? reportPath(form.id) : crm.reports),
      },
    );
  };

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        send(true);
      }}
    >
      {context ? (
        <div className="ctx">
          <Avatar name={context.name} color={KIND_COLOR.client} size="lg" />
          <div>
            <b>{context.name}</b>
            <span>{context.detail}</span>
          </div>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="r-client">Client</label>
          <select id="r-client" className="in" required value={form.clientId ?? ""} onChange={(e) => set("clientId", e.target.value || null)}>
            <option value="">Choisir…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field-row">
        <div className="field">
          <label htmlFor="r-date">Date de l&apos;intervention</label>
          <input id="r-date" className="in" type="date" required disabled={Boolean(form.encounterId)} value={form.visitDate} onChange={(e) => set("visitDate", e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="r-min">Durée sur place (minutes)</label>
          <input
            id="r-min"
            className="in"
            type="number"
            inputMode="numeric"
            min={5}
            max={1440}
            step={5}
            value={form.durationMinutes ?? ""}
            onChange={(e) => set("durationMinutes", e.target.value ? Number(e.target.value) : null)}
          />
        </div>
        {helpers ? (
          <div className="field">
            <label htmlFor="r-helper">Intervenant</label>
            <select id="r-helper" className="in" value={form.companionId ?? ""} onChange={(e) => set("companionId", e.target.value || null)}>
              <option value="">Non précisé</option>
              {helpers.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="field">
        <span className="lbl" id="r-services">
          Ce qui a été fait
        </span>
        <div className="checks" role="group" aria-labelledby="r-services">
          {services.map((s) => (
            <label className="chk" key={s.slug}>
              <input type="checkbox" checked={form.services.includes(s.slug)} onChange={() => toggle(s.slug)} />
              {s.name}
            </label>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="r-summary">Le rapport</label>
        <span className="hint">
          Ce que vous avez fait, ce qui reste à prévoir, un mot sur la visite. Le client lit ce texte dans son espace : écrivez comme vous le lui diriez.
        </span>
        <textarea
          id="r-summary"
          className="in big"
          required
          maxLength={6000}
          value={form.summary}
          onChange={(e) => set("summary", e.target.value)}
          placeholder="Par exemple : ménage du séjour et de la cuisine, repassage de deux machines. Il manque du produit pour les vitres, je le note pour la prochaine fois."
        />
      </div>

      <div className="field">
        <span className="lbl" id="r-mood">
          Comment s&apos;est passée la visite ?
        </span>
        <div className="checks" role="radiogroup" aria-labelledby="r-mood">
          {moods.map((m) => (
            <label className="chk" key={m.value}>
              <input type="radio" name="mood" checked={form.mood === m.value} onChange={() => set("mood", m.value)} onClick={() => form.mood === m.value && set("mood", null)} />
              {m.label}
            </label>
          ))}
        </div>
        <span className="hint">Pour l&apos;équipe uniquement : le client ne voit pas cette réponse.</span>
      </div>

      <label className={"notice" + (form.needsAttention ? " warn" : "")}>
        <input type="checkbox" checked={form.needsAttention} onChange={(e) => set("needsAttention", e.target.checked)} />
        <span>
          <b>Signaler un point d&apos;attention à l&apos;équipe</b>
          <span>Quelque chose vous inquiète ou demande une suite : le bureau reçoit une alerte et rappelle. Le client ne voit pas cette case.</span>
        </span>
      </label>

      <div className="field">
        <label htmlFor="r-note">Note pour l&apos;équipe {form.needsAttention ? "" : "(facultatif)"}</label>
        <span className="hint">Jamais montrée au client.</span>
        <textarea
          id="r-note"
          className="in"
          rows={3}
          maxLength={4000}
          required={form.needsAttention}
          value={form.internalNote}
          onChange={(e) => set("internalNote", e.target.value)}
          placeholder={form.needsAttention ? "Dites à l'équipe ce qui se passe." : "Matériel à prévoir, accès, changement d'horaire souhaité…"}
        />
      </div>

      <div className="form-f">
        <button type="submit" className="btn primary" disabled={pending}>
          <Icon name="send" /> {pending ? "Envoi…" : form.published ? "Enregistrer" : "Publier le rapport"}
        </button>
        {form.published ? null : (
          <button type="button" className="btn" disabled={pending || !form.summary.trim()} onClick={() => send(false)}>
            Enregistrer le brouillon
          </button>
        )}
        <Link className="btn ghost" href={backTo}>
          Annuler
        </Link>
      </div>
    </form>
  );
}
