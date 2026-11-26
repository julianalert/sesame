import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, type BadgeTone } from "@/components/ui/primitives";
import { formatShortDateTime } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addNote } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import type { Fit } from "@/lib/quiz";
import type { EncounterStatus, LeadStatus, Note, PlanStatus } from "@/lib/types";

/** Compact controls: the CRM is a dense staff tool, unlike the public pages. */
export const control =
  "h-10 w-full rounded-md border border-input bg-surface px-3 text-[15px] text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30";

export const leadTone: Record<LeadStatus, BadgeTone> = {
  new: "primary",
  contacted: "warning",
  discovery_booked: "warning",
  discovery_done: "primary",
  subscribed: "success",
  waitlist: "neutral",
  lost: "neutral",
};
export const fitTone: Record<Fit, BadgeTone> = { qualified: "success", waitlist: "neutral", review: "warning" };
export const planTone: Record<PlanStatus, BadgeTone> = {
  active: "success",
  paused: "warning",
  cancelled: "neutral",
};
export const encounterTone: Record<EncounterStatus, BadgeTone> = {
  scheduled: "primary",
  completed: "success",
  cancelled_client: "neutral",
  cancelled_team: "warning",
};

export function PageTitle({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold text-navy">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({
  title,
  children,
  className,
  aside,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <Card className={cn("p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-navy">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </Card>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Card className="p-5">
      <p className="text-[15px] text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-navy">{value}</p>
    </Card>
  );
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-border text-[13px] uppercase tracking-wide text-muted-foreground">
            {head.map((cell, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </Card>
  );
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("px-4 py-3 align-middle", className)} {...props} />;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-2 text-[15px] text-muted-foreground">{children}</p>;
}

export function FormField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-navy">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Definition row used on detail pages. */
export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-[15px] text-muted-foreground">{label}</dt>
      <dd className="text-[15px] font-medium text-navy">{children}</dd>
    </div>
  );
}

export function NotesPanel({
  notes,
  target,
  dict,
}: {
  notes: Note[];
  target: { lead_id?: string; client_id?: string };
  dict: Dictionary;
}) {
  const c = dict.admin.common;
  return (
    <Panel title={c.notes}>
      <form action={addNote} className="space-y-3">
        {target.lead_id && <input type="hidden" name="lead_id" value={target.lead_id} />}
        {target.client_id && <input type="hidden" name="client_id" value={target.client_id} />}
        <textarea
          name="body"
          required
          maxLength={4000}
          aria-label={c.addNote}
          placeholder={c.notePlaceholder}
          className={cn(control, "h-24 py-2")}
        />
        <Button type="submit" size="sm" variant="outline">
          {c.addNote}
        </Button>
      </form>
      {notes.length > 0 && (
        <ul className="mt-5 space-y-4 border-t border-border pt-4">
          {notes.map((note) => (
            <li key={note.id}>
              <p className="text-[13px] text-muted-foreground">{formatShortDateTime(note.created_at)}</p>
              <p className="whitespace-pre-wrap text-[15px] text-navy">{note.body}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
