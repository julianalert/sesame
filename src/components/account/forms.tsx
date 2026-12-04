"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createRequest, updatePreferences, type FormState } from "@/lib/actions/account";
import { requestKinds, type AccountRecord } from "@/lib/types";

const idle: FormState = { status: "idle" };

export function RequestForm({
  clientId,
  copy,
  genericError,
}: {
  clientId: string;
  copy: Dictionary["account"]["request"];
  genericError: string;
}) {
  const [state, action, pending] = useActionState(createRequest, idle);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="client_id" value={clientId} />
      <Field label={copy.kind} htmlFor={`kind-${clientId}`}>
        <Select id={`kind-${clientId}`} name="kind" defaultValue="book">
          {requestKinds.map((kind) => (
            <option key={kind} value={kind}>
              {copy.kinds[kind]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={copy.preferred} htmlFor={`preferred-${clientId}`}>
        <Input
          id={`preferred-${clientId}`}
          name="preferred_time"
          maxLength={200}
          placeholder={copy.preferredPlaceholder}
        />
      </Field>
      <Field label={copy.message} htmlFor={`message-${clientId}`}>
        <Textarea id={`message-${clientId}`} name="message" maxLength={2000} />
      </Field>
      {state.status === "ok" && <Notice tone="success">{copy.sent}</Notice>}
      {state.status === "error" && (
        <Notice tone="danger" role="alert">
          {genericError}
        </Notice>
      )}
      <Button type="submit" disabled={pending}>
        {copy.submit}
      </Button>
    </form>
  );
}

export function PreferencesForm({
  clientId,
  details,
  shareWithPayer,
  shareReports,
  copy,
  genericError,
}: {
  clientId: string;
  details: NonNullable<AccountRecord["details"]>;
  shareWithPayer: boolean;
  /** Undefined until the database knows about reports: the choice is then not offered. */
  shareReports?: boolean;
  copy: Dictionary["account"]["prefs"];
  genericError: string;
}) {
  const [state, action, pending] = useActionState(updatePreferences, idle);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="client_id" value={clientId} />
      <Field label={copy.phone} htmlFor="pref-phone">
        <Input id="pref-phone" name="phone" type="tel" defaultValue={details.phone ?? ""} maxLength={40} />
      </Field>
      <Field label={copy.preferences} htmlFor="pref-text">
        <Textarea id="pref-text" name="preferences" defaultValue={details.preferences ?? ""} maxLength={2000} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={copy.emergencyName} htmlFor="pref-em-name">
          <Input
            id="pref-em-name"
            name="emergency_contact_name"
            defaultValue={details.emergency_contact_name ?? ""}
            maxLength={120}
          />
        </Field>
        <Field label={copy.emergencyPhone} htmlFor="pref-em-phone">
          <Input
            id="pref-em-phone"
            name="emergency_contact_phone"
            type="tel"
            defaultValue={details.emergency_contact_phone ?? ""}
            maxLength={40}
          />
        </Field>
      </div>
      {details.has_payer && (
        <label className="flex cursor-pointer items-start gap-3 text-base text-navy">
          <input
            type="checkbox"
            name="share_with_payer"
            defaultChecked={shareWithPayer}
            className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
          />
          {copy.share}
        </label>
      )}
      {details.has_payer && shareReports !== undefined && (
        <label className="flex cursor-pointer items-start gap-3 text-base text-navy">
          <input type="hidden" name="reports_choice" value="1" />
          <input
            type="checkbox"
            name="share_reports_with_payer"
            defaultChecked={shareReports}
            className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
          />
          {copy.shareReports}
        </label>
      )}
      {state.status === "ok" && <Notice tone="success">{copy.saved}</Notice>}
      {state.status === "error" && (
        <Notice tone="danger" role="alert">
          {genericError}
        </Notice>
      )}
      <Button type="submit" variant="outline" disabled={pending}>
        {copy.save}
      </Button>
    </form>
  );
}
