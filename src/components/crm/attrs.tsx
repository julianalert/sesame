"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions/crm";
import type { Option } from "@/lib/crm/labels";
import { Icon, Pill, cssVars } from "./ui";
import { useToast } from "./workspace";

export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "date" | "email" | "tel" | "number" | "yesno";
  icon?: string;
  options?: Option[];
  /** Label of the empty choice of a select; leave out when a value is required. */
  none?: string;
  /** Round pill with a dot (statuses). */
  status?: boolean;
  placeholder?: string;
  /** Heading shown above this field. */
  group?: string;
  step?: string;
};

const TYPE_ICON: Record<Field["type"], string> = {
  text: "text",
  textarea: "text",
  select: "select",
  date: "calendar",
  email: "at",
  tel: "phone",
  number: "hash",
  yesno: "select",
};
const YES_NO: Option[] = [
  { value: "true", label: "Oui", color: "var(--c3)" },
  { value: "false", label: "Non", color: "var(--fg3)" },
];

/**
 * Properties of a record. Each field saves as soon as it changes: no "save"
 * button, and a refused change puts the old value back.
 */
export function AttrPanel({
  title,
  icon = "select",
  color,
  fields,
  values,
  save,
}: {
  title: string;
  icon?: string;
  color?: string;
  fields: Field[];
  values: Record<string, string>;
  save: (patch: Record<string, unknown>) => Promise<ActionResult>;
}) {
  const toast = useToast();
  const [, start] = useTransition();
  const [vals, setVals] = useState(values);
  const editing = useRef<string | null>(null);

  // Follow the server's data, except for the field being typed in.
  useEffect(() => {
    setVals((current) => {
      const next = { ...values };
      if (editing.current) next[editing.current] = current[editing.current];
      return next;
    });
  }, [values]);

  const commit = (field: Field, value: string) => {
    const before = values[field.key] ?? "";
    if (before.trim() === value.trim()) return;
    start(async () => {
      const result = await save({ [field.key]: field.type === "yesno" ? value === "true" : value });
      if (result.error) {
        toast(result.error);
        setVals((v) => ({ ...v, [field.key]: before }));
      }
    });
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast(`Copié : ${value}`);
    } catch {
      toast("Copie impossible.");
    }
  };

  return (
    <section className="rsec props" aria-label={title} style={color ? cssVars({ "--pc": color }) : undefined}>
      <h2 className="sec-h">
        <Icon name={icon} /> {title}
      </h2>
      <div className="attrs">
        {fields.map((field) => {
          const id = `f-${field.key}`;
          const v = vals[field.key] ?? "";
          const common = {
            id,
            value: v,
            onFocus: () => {
              editing.current = field.key;
            },
          };
          let input: React.ReactNode;
          if (field.type === "select" || field.type === "yesno") {
            const options = field.type === "yesno" ? YES_NO : (field.options ?? []);
            const current = options.find((o) => o.value === v);
            input = (
              <div className="selv">
                {current ? (
                  <Pill color={current.color} status={field.status}>
                    {current.label}
                  </Pill>
                ) : (
                  <span className="ph">{field.none ?? "Vide"}</span>
                )}
                <select
                  {...common}
                  onBlur={() => {
                    editing.current = null;
                  }}
                  onChange={(e) => {
                    setVals((s) => ({ ...s, [field.key]: e.target.value }));
                    commit(field, e.target.value);
                  }}
                >
                  {field.none !== undefined ? <option value="">{field.none}</option> : null}
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          } else if (field.type === "textarea") {
            input = (
              <textarea
                {...common}
                className="in"
                rows={1}
                placeholder={field.placeholder ?? "Vide"}
                onChange={(e) => setVals((s) => ({ ...s, [field.key]: e.target.value }))}
                onBlur={(e) => {
                  editing.current = null;
                  commit(field, e.target.value);
                }}
              />
            );
          } else {
            input = (
              <input
                {...common}
                className="in"
                type={field.type}
                placeholder={field.placeholder ?? "Vide"}
                data-empty={v ? undefined : ""}
                step={field.step}
                onChange={(e) => setVals((s) => ({ ...s, [field.key]: e.target.value }))}
                onBlur={(e) => {
                  editing.current = null;
                  commit(field, e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
              />
            );
          }
          // E-mail, phone: write or call, and copy. The stored value, not the one being typed.
          const saved = (values[field.key] ?? "").trim();
          const go = saved ? (field.type === "email" ? `mailto:${saved}` : field.type === "tel" ? `tel:${saved.replace(/\s+/g, "")}` : null) : null;
          return (
            <div key={field.key} style={{ display: "contents" }}>
              {field.group ? <p className="attr-h">{field.group}</p> : null}
              <div className="attr">
                <label htmlFor={id} title={field.label}>
                  <Icon name={field.icon ?? TYPE_ICON[field.type]} />
                  <span>{field.label}</span>
                </label>
                {input}
                {go ? (
                  <span className="attr-acts">
                    <a
                      className="ibtn sm"
                      href={go}
                      title={field.type === "email" ? "Écrire" : "Appeler"}
                      aria-label={field.type === "email" ? `Écrire à ${saved}` : `Appeler le ${saved}`}
                    >
                      <Icon name={field.type === "email" ? "mail" : "phone"} />
                    </a>
                    <button type="button" className="ibtn sm" title="Copier" aria-label={`Copier ${saved}`} onClick={() => copy(saved)}>
                      <Icon name="copy" />
                    </button>
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
