import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { saveClient } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { frequencyKeys, site } from "@/lib/site";
import { planStatuses, plans, type Client, type Companion } from "@/lib/types";
import { control, FormField } from "./ui";

export function ClientForm({
  client,
  companions,
  dict,
}: {
  client?: Client;
  companions: Pick<Companion, "id" | "full_name">[];
  dict: Dictionary;
}) {
  const a = dict.admin;
  const c = a.clients;
  const id = (name: string) => `client-${client?.id ?? "new"}-${name}`;

  const input = (name: keyof Client, label: string, type = "text") => (
    <FormField label={label} htmlFor={id(name)}>
      <input
        id={id(name)}
        name={name}
        type={type}
        defaultValue={(client?.[name] as string | null) ?? ""}
        required={name === "full_name"}
        className={control}
      />
    </FormField>
  );

  return (
    // `key` remounts the form after a save so every field shows the stored value;
    // React otherwise resets selects to the values they had before the save.
    <form key={client ? JSON.stringify(client) : "new"} action={saveClient} className="space-y-6">
      {client && <input type="hidden" name="id" value={client.id} />}

      <fieldset>
        <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">{c.beneficiary}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("full_name", c.fullName)}
          {input("phone", a.common.phone, "tel")}
          {input("email", a.common.email, "email")}
          {input("address", c.address)}
          {input("emergency_contact_name", c.emergencyName)}
          {input("emergency_contact_phone", c.emergencyPhone, "tel")}
          <FormField label={c.preferences} htmlFor={id("preferences")} className="sm:col-span-2">
            <textarea
              id={id("preferences")}
              name="preferences"
              defaultValue={client?.preferences ?? ""}
              className={cn(control, "h-20 py-2")}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">{c.payer}</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {input("payer_name", c.payerName)}
          {input("payer_email", c.payerEmail, "email")}
          {input("payer_phone", c.payerPhone, "tel")}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">{c.plan}</legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label={c.plan} htmlFor={id("plan")}>
            <select id={id("plan")} name="plan" defaultValue={client?.plan ?? "discovery"} className={control}>
              {plans.map((plan) => (
                <option key={plan} value={plan}>
                  {a.planNames[plan]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={c.planStatus} htmlFor={id("plan_status")}>
            <select
              id={id("plan_status")}
              name="plan_status"
              defaultValue={client?.plan_status ?? "active"}
              className={control}
            >
              {planStatuses.map((status) => (
                <option key={status} value={status}>
                  {a.planStatus[status]}
                </option>
              ))}
            </select>
          </FormField>
          {input("plan_started_at", c.planStartedAt, "date")}
          <FormField label={c.frequency} htmlFor={id("frequency")}>
            <select id={id("frequency")} name="frequency" defaultValue={client?.frequency ?? ""} className={control}>
              <option value="">-</option>
              {frequencyKeys.map((key) => (
                <option key={key} value={key}>
                  {dict.quiz.rhythm.options[key]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={c.duration} htmlFor={id("encounter_minutes")}>
            <input
              id={id("encounter_minutes")}
              name="encounter_minutes"
              type="number"
              min={15}
              max={site.maxEncounterMinutes}
              step={15}
              defaultValue={client?.encounter_minutes ?? site.encounterMinutes}
              className={control}
            />
          </FormField>
          <FormField label={c.monthlyPrice} htmlFor={id("monthly_price")}>
            <input
              id={id("monthly_price")}
              name="monthly_price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={client?.monthly_price ?? ""}
              className={control}
            />
          </FormField>
          <FormField label={c.companion} htmlFor={id("companion_id")}>
            <select
              id={id("companion_id")}
              name="companion_id"
              defaultValue={client?.companion_id ?? ""}
              className={control}
            >
              <option value="">-</option>
              {companions.map((companion) => (
                <option key={companion.id} value={companion.id}>
                  {companion.full_name}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </fieldset>

      <Button type="submit" size="sm" className="h-10">
        {a.common.save}
      </Button>
    </form>
  );
}
