import type { ContactMethod, Fit, Mobility, OfferChoice, Rhythm, Who, Zone } from "@/lib/quiz";
import type { FrequencyKey } from "@/lib/site";

export const leadStatuses = [
  "new",
  "contacted",
  "discovery_booked",
  "discovery_done",
  "subscribed",
  "waitlist",
  "lost",
] as const;
export type LeadStatus = (typeof leadStatuses)[number];

/** discovery = free first meeting, subscription = regular meetings. */
export const plans = ["none", "discovery", "subscription"] as const;
export type Plan = (typeof plans)[number];

export const planStatuses = ["active", "paused", "cancelled"] as const;
export type PlanStatus = (typeof planStatuses)[number];

export const encounterStatuses = ["scheduled", "completed", "cancelled_client", "cancelled_team"] as const;
export type EncounterStatus = (typeof encounterStatuses)[number];

export const requestKinds = ["book", "reschedule", "pause", "other"] as const;
export type RequestKind = (typeof requestKinds)[number];
export type RequestStatus = "open" | "done";

export type Lead = {
  id: string;
  created_at: string;
  status: LeadStatus;
  fit: Fit;
  locale: string;
  requester_type: Who;
  full_name: string;
  phone: string;
  email: string | null;
  contact_method: ContactMethod;
  beneficiary_name: string | null;
  beneficiary_aware: boolean | null;
  activities: string[];
  activity_other: string | null;
  zone: Zone;
  mobility: Mobility;
  rhythm: Rhythm;
  /** Null on leads created before the three offers existed. */
  offer: OfferChoice | null;
  time_prefs: string[];
  message: string | null;
  source: string | null;
  client_id: string | null;
};

export type Companion = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  bio: string | null;
  active: boolean;
};

export type Client = {
  id: string;
  created_at: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  user_id: string | null;
  payer_name: string | null;
  payer_email: string | null;
  payer_phone: string | null;
  payer_user_id: string | null;
  plan: Plan;
  plan_status: PlanStatus;
  plan_started_at: string | null;
  frequency: FrequencyKey | null;
  encounter_minutes: number;
  monthly_price: number | null;
  companion_id: string | null;
  preferences: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  share_with_payer: boolean;
  locale: string;
};

export type Encounter = {
  id: string;
  client_id: string;
  companion_id: string | null;
  starts_at: string;
  duration_minutes: number;
  activity: string | null;
  meeting_place: string | null;
  status: EncounterStatus;
  actual_minutes: number | null;
};

export type ClientRequest = {
  id: string;
  created_at: string;
  client_id: string;
  kind: RequestKind;
  preferred_time: string | null;
  message: string | null;
  status: RequestStatus;
};

export type Note = { id: string; created_at: string; body: string };

/** Shape returned by the `ladoalado_my_account()` database function. */
export type AccountRecord = {
  id: string;
  relation: "beneficiary" | "payer";
  full_name: string;
  plan: Plan;
  plan_status: PlanStatus;
  frequency: FrequencyKey | null;
  encounter_minutes: number;
  monthly_price: number | null;
  share_with_payer: boolean;
  companion: { full_name: string; bio: string | null } | null;
  details: {
    phone: string | null;
    preferences: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    has_payer: boolean;
  } | null;
  encounters:
    | Array<{
        id: string;
        starts_at: string;
        duration_minutes: number;
        activity: string | null;
        meeting_place: string | null;
        status: EncounterStatus;
        companion_name: string | null;
      }>
    | null;
  requests: Array<{
    id: string;
    created_at: string;
    kind: RequestKind;
    preferred_time: string | null;
    message: string | null;
    status: RequestStatus;
  }>;
};
