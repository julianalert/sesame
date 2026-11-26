import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { BadgeTone } from "@/components/ui/primitives";
import { formatShortDateTime } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { scheduleEncounter, updateEncounter } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { services } from "@/content/services";
import { site } from "@/lib/site";
import { encounterStatuses, type Companion, type Encounter } from "@/lib/types";
import { control, Empty, encounterTone, FormField, Table, Td } from "./ui";

const dot: Record<BadgeTone, string> = {
  neutral: "bg-muted-foreground/50",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
};

export type EncounterWithNames = Encounter & {
  clients?: { full_name: string } | null;
  companions?: { full_name: string } | null;
};

export function ScheduleForm({
  dict,
  companions,
  clients,
  clientId,
  defaultCompanionId,
  defaultMinutes,
}: {
  dict: Dictionary;
  companions: Pick<Companion, "id" | "full_name">[];
  /** Omit when the form sits on a client page (use `clientId`). */
  clients?: Array<{ id: string; full_name: string; companion_id: string | null }>;
  clientId?: string;
  defaultCompanionId?: string | null;
  /** Length agreed with this client; falls back to the standard 45 minutes. */
  defaultMinutes?: number;
}) {
  const e = dict.admin.encounters;
  return (
    <form action={scheduleEncounter} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {clientId ? (
        <input type="hidden" name="client_id" value={clientId} />
      ) : (
        <FormField label={e.client} htmlFor="enc-client">
          <select id="enc-client" name="client_id" required className={control} defaultValue="">
            <option value="" disabled>
              -
            </option>
            {clients?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name}
              </option>
            ))}
          </select>
        </FormField>
      )}
      <FormField label={e.when} htmlFor="enc-when">
        <input id="enc-when" name="starts_at" type="datetime-local" required className={control} />
      </FormField>
      <FormField label={e.duration} htmlFor="enc-duration">
        <input
          id="enc-duration"
          name="duration_minutes"
          type="number"
          min={15}
          step={5}
          key={defaultMinutes ?? site.encounterMinutes}
          defaultValue={defaultMinutes ?? site.encounterMinutes}
          className={control}
        />
      </FormField>
      <FormField label={e.companion} htmlFor="enc-companion">
        <select
          key={defaultCompanionId ?? "none"}
          id="enc-companion"
          name="companion_id"
          className={control}
          defaultValue={defaultCompanionId ?? ""}
        >
          <option value="">-</option>
          {companions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label={e.activity} htmlFor="enc-activity">
        <input id="enc-activity" name="activity" list="enc-activities" maxLength={200} className={control} />
        <datalist id="enc-activities">
          {services.map((service) => (
            <option key={service.slug} value={service.name} />
          ))}
        </datalist>
      </FormField>
      <FormField label={e.place} htmlFor="enc-place">
        <input id="enc-place" name="meeting_place" maxLength={200} className={control} />
      </FormField>
      <div className="sm:col-span-2 lg:col-span-3">
        <Button type="submit" size="sm">
          {e.schedule}
        </Button>
      </div>
    </form>
  );
}

export function EncounterTable({
  encounters,
  dict,
  showClient = true,
}: {
  encounters: EncounterWithNames[];
  dict: Dictionary;
  showClient?: boolean;
}) {
  const a = dict.admin;
  if (!encounters.length) return <Empty>{a.common.empty}</Empty>;
  return (
    <Table
      head={[
        a.common.date,
        ...(showClient ? [a.encounters.client] : []),
        a.encounters.companion,
        a.encounters.activity,
        a.common.status,
        a.encounters.actualMinutes,
      ]}
    >
      {encounters.map((enc) => (
        <tr key={enc.id}>
          <Td className="whitespace-nowrap font-medium text-navy">{formatShortDateTime(enc.starts_at)}</Td>
          {showClient && (
            <Td>
              <Link
                href={`/admin/clients/${enc.client_id}`}
                className="font-semibold text-primary hover:underline"
              >
                {enc.clients?.full_name ?? a.common.none}
              </Link>
            </Td>
          )}
          <Td>{enc.companions?.full_name ?? a.common.none}</Td>
          <Td className="text-muted-foreground">
            {[enc.activity, enc.meeting_place].filter(Boolean).join(" · ") || a.common.none}
          </Td>
          <Td colSpan={2}>
            <form action={updateEncounter} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={enc.id} />
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", dot[encounterTone[enc.status]])} />
              <select
                key={enc.status}
                name="status"
                defaultValue={enc.status}
                aria-label={a.common.status}
                className={cn(control, "w-auto min-w-40")}
              >
                {encounterStatuses.map((status) => (
                  <option key={status} value={status}>
                    {a.encounterStatus[status]}
                  </option>
                ))}
              </select>
              <input
                key={enc.actual_minutes ?? "none"}
                name="actual_minutes"
                type="number"
                min={1}
                defaultValue={enc.actual_minutes ?? ""}
                aria-label={a.encounters.actualMinutes}
                placeholder={dict.common.minutes}
                className={cn(control, "w-20")}
              />
              <Button type="submit" size="sm" variant="outline">
                {a.common.update}
              </Button>
            </form>
          </Td>
        </tr>
      ))}
    </Table>
  );
}
