import "server-only";
import type {
  AccountRecord,
  AudienceData,
  Agenda,
  Client,
  ClientReport,
  ClientRequest,
  Companion,
  Encounter,
  EncounterStatus,
  HelperClient,
  Lead,
  LeadStatus,
  Note,
  Page,
  Report,
  ReportLite,
  Task,
} from "@/lib/types";
import { isDemo } from "./demo";

/**
 * Everything the team works with day to day, loaded once per request. It is
 * small (a local business): pages filter it instead of asking the database
 * again. Visits and reports only cover a window around today; the history of
 * one client is read on its own page.
 */
export type Core = {
  clients: Client[];
  companions: Companion[];
  leads: Lead[];
  tasks: Task[];
  requests: ClientRequest[];
  /** From 60 days ago to 90 days ahead. */
  encounters: Encounter[];
  /** The last 60 days, plus any report still flagged. */
  reports: ReportLite[];
  /** Keys of the alerts the team chose to ignore. */
  dismissed: string[];
};

export type ReportQuery = {
  id?: string;
  clientId?: string;
  companionId?: string;
  flagged?: boolean;
  limit?: number;
  offset?: number;
};

export type ReportInput = {
  id: string | null;
  clientId: string | null;
  encounterId: string | null;
  companionId: string | null;
  visitDate: string | null;
  durationMinutes: number | null;
  services: string[];
  mood: string | null;
  summary: string;
  internalNote: string | null;
  needsAttention: boolean;
  publish: boolean;
};

export type ClientValues = Partial<Omit<Client, "id" | "created_at" | "user_id" | "payer_user_id" | "locale">>;
export type CompanionValues = Partial<Omit<Companion, "id" | "user_id">>;
export type NewEncounter = Pick<
  Encounter,
  "client_id" | "companion_id" | "starts_at" | "duration_minutes" | "activity" | "meeting_place"
>;
export type EncounterPatch = Partial<
  Pick<Encounter, "status" | "actual_minutes" | "companion_id" | "starts_at" | "duration_minutes" | "activity" | "meeting_place">
>;
export type NoteTarget = { client_id?: string; lead_id?: string };
export type StatsData = {
  encounters: Array<Pick<Encounter, "id" | "starts_at" | "duration_minutes" | "actual_minutes" | "status" | "companion_id" | "client_id">>;
  reports: Array<{ visit_date: string; companion_id: string | null; encounter_id: string | null }>;
};
export type Identity = { role: "staff" | "client"; full_name: string | null; companion_id: string | null };

/**
 * Every read and write of the admin space. Two implementations: Supabase
 * (`supabase-store.ts`) and sample data in memory (`demo-store.ts`).
 * Authorisation is not decided here: the database enforces it (row-level
 * security and the SECURITY DEFINER functions), and the actions check the
 * session before calling.
 */
export interface Store {
  /** Null when the signed-in person has no profile, `undefined` when the migration is missing. */
  whoami(): Promise<Identity | null | undefined>;

  // Staff
  core(): Promise<Core>;
  clientEncounters(clientId: string): Promise<Encounter[]>;
  clientRequests(clientId: string): Promise<ClientRequest[]>;
  notes(target: NoteTarget): Promise<Note[]>;
  stats(sinceIso: string): Promise<StatsData>;
  audience(fromIso: string, toIso: string): Promise<AudienceData | null>;
  admins(): Promise<Array<{ email: string; signedIn: boolean }>>;

  // Staff and helpers
  reports(query: ReportQuery): Promise<Page<Report>>;

  // Helpers
  agenda(): Promise<Agenda | null>;
  helperClient(clientId: string): Promise<HelperClient | null>;

  // Client space
  myAccount(): Promise<{ records: AccountRecord[]; failed: boolean }>;
  myReports(clientId: string, limit: number, offset: number): Promise<Page<ClientReport>>;

  // Writes
  saveClient(id: string | null, values: ClientValues): Promise<string>;
  convertLead(id: string): Promise<string>;
  setLeadStatus(id: string, status: LeadStatus): Promise<void>;
  addNote(target: NoteTarget, body: string, authorId: string): Promise<void>;
  addEncounters(rows: NewEncounter[]): Promise<void>;
  updateEncounter(id: string, patch: EncounterPatch): Promise<void>;
  deleteEncounter(id: string): Promise<void>;
  saveCompanion(id: string | null, values: CompanionValues): Promise<string>;
  closeRequest(id: string): Promise<void>;
  addTask(values: Pick<Task, "title" | "due" | "client_id" | "lead_id">, authorId: string): Promise<void>;
  setTaskDone(id: string, done: boolean): Promise<void>;
  deleteTask(id: string): Promise<void>;
  dismissAlert(key: string, userId: string): Promise<void>;
  restoreAlert(key: string): Promise<void>;
  saveReport(input: ReportInput): Promise<string>;
  deleteReport(id: string): Promise<void>;
  handleAttention(id: string): Promise<void>;
  setStaff(email: string, staff: boolean): Promise<void>;
}

export type { EncounterStatus };

/** Raised by a store when the database refuses a write; the message is shown to the user. */
export class StoreError extends Error {}

export async function getStore(): Promise<Store> {
  if (isDemo) return (await import("./demo-store")).demoStore;
  return (await import("./supabase-store")).supabaseStore;
}
