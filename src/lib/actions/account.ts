"use server";

import { refresh } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { isDemo } from "@/lib/crm/demo";
import { createClient } from "@/lib/supabase/server";
import { requestKinds, type RequestKind } from "@/lib/types";

export type FormState = { status: "idle" | "ok" | "error" };

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

/** Authorization lives in the database functions; these only pass the session through. */
export async function createRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getSessionUser())) return { status: "error" };
  const kind = text(formData, "kind") as RequestKind;
  if (!requestKinds.includes(kind)) return { status: "error" };
  // Demo mode: sample data, nothing is stored.
  if (isDemo) return { status: "ok" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("ladoalado_create_request", {
    p_client_id: text(formData, "client_id"),
    p_kind: kind,
    p_preferred_time: text(formData, "preferred_time"),
    p_message: text(formData, "message"),
  });
  if (error) return { status: "error" };
  refresh();
  return { status: "ok" };
}

export async function updatePreferences(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getSessionUser())) return { status: "error" };
  if (isDemo) return { status: "ok" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("ladoalado_update_my_preferences", {
    p_client_id: text(formData, "client_id"),
    p_phone: text(formData, "phone"),
    p_preferences: text(formData, "preferences"),
    p_emergency_contact_name: text(formData, "emergency_contact_name"),
    p_emergency_contact_phone: text(formData, "emergency_contact_phone"),
    p_share_with_payer: formData.get("share_with_payer") === "on",
    // The form only asks once the database knows about reports (admin-space migration).
    ...(formData.has("reports_choice") ? { p_share_reports_with_payer: formData.get("share_reports_with_payer") === "on" } : {}),
  });
  if (error) return { status: "error" };
  refresh();
  return { status: "ok" };
}
