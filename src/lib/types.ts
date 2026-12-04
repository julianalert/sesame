import type { ContactMethod, Fit, Mobility, OfferChoice, Rhythm, Who, Zone } from "@/lib/quiz";
import type { OfferSlug } from "@/content/offers";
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
  /** The account of the helper, once they have signed in with their e-mail. */
  user_id: string | null;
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
  share_reports_with_payer: boolean;
  /** Which of the three offers the client is on. */
  offer: OfferSlug | null;
  /** Door code, floor, where the key is. Shown to the helper. */
  access_notes: string | null;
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
  /** Missing until the admin-space migration has been run. */
  share_reports_with_payer?: boolean;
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

/** How the visit went, as the helper saw it. */
export const moods = ["very_good", "good", "tired", "low"] as const;
export type Mood = (typeof moods)[number];

/** A visit report, as the team reads it (`ladoalado_team_reports()`). */
export type Report = {
  id: string;
  created_at: string;
  updated_at: string;
  client_id: string;
  client_name: string;
  encounter_id: string | null;
  companion_id: string | null;
  companion_name: string | null;
  /** Calendar day of the visit, "2026-12-02". */
  visit_date: string;
  duration_minutes: number | null;
  /** Service slugs from `content/services`. */
  services: string[];
  mood: Mood | null;
  /** What the client reads. */
  summary: string;
  /** For the team only. */
  internal_note: string | null;
  needs_attention: boolean;
  attention_handled_at: string | null;
  status: "draft" | "published";
  published_at: string | null;
  can_edit: boolean;
};

/** The columns of a report the alerts and counters need. */
export type ReportLite = Pick<
  Report,
  | "id"
  | "created_at"
  | "client_id"
  | "encounter_id"
  | "companion_id"
  | "visit_date"
  | "needs_attention"
  | "attention_handled_at"
  | "status"
>;

/** A report as the client reads it (`ladoalado_my_reports()`): no team note, no flag. */
export type ClientReport = Pick<
  Report,
  "id" | "visit_date" | "duration_minutes" | "services" | "mood" | "summary" | "companion_name"
>;

export type Page<T> = { total: number; items: T[] };

export type Task = {
  id: string;
  created_at: string;
  title: string;
  /** Calendar day, or null for "some day". */
  due: string | null;
  done: boolean;
  done_at: string | null;
  client_id: string | null;
  lead_id: string | null;
};

/** What a helper may know about a client: what the visit needs, nothing about money. */
export type ClientCard = Pick<
  Client,
  | "id"
  | "full_name"
  | "phone"
  | "address"
  | "access_notes"
  | "preferences"
  | "emergency_contact_name"
  | "emergency_contact_phone"
  | "offer"
>;

export type HelperVisit = Pick<Encounter, "id" | "starts_at" | "duration_minutes" | "activity" | "meeting_place" | "status"> & {
  has_report: boolean;
};

/** Shape returned by `ladoalado_companion_agenda()`. */
export type Agenda = {
  companion: { id: string; full_name: string };
  upcoming: Array<HelperVisit & { client: ClientCard }>;
  to_report: Array<
    Pick<Encounter, "id" | "starts_at" | "duration_minutes" | "activity" | "status"> & {
      client: { id: string; full_name: string };
    }
  >;
  clients: Array<{
    id: string;
    full_name: string;
    address: string | null;
    phone: string | null;
    regular: boolean;
    next_at: string | null;
    last_report_on: string | null;
  }>;
};

/** Shape returned by `ladoalado_companion_client()`. */
export type HelperClient = ClientCard & { encounters: HelperVisit[] };

/** Shape returned by the `ladoalado_audience()` database function. */
export type AudienceData = {
  /** First event ever recorded, or null before the first visit. */
  since: string | null;
  visitors: number;
  pageviews: number;
  /** Visitors who went at least this far: the eight questions, then the sent form. */
  depths: number[];
  days: Array<{ day: string; visitors: number; leads: number }>;
  pages: Array<{ path: string; visitors: number; views: number }>;
  sources: Array<{ source: string; visitors: number; forms: number; leads: number }>;
  devices: Partial<Record<"mobile" | "desktop", number>>;
  leads: Partial<Record<LeadStatus, number>>;
};
