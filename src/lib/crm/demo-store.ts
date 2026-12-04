import "server-only";
import { cookies } from "next/headers";
import { addDays, dayOf, localToIso, todayIso } from "@/i18n/format";
import type {
  AccountRecord,
  Agenda,
  Client,
  ClientCard,
  ClientRequest,
  Companion,
  Encounter,
  Lead,
  Note,
  Report,
  Task,
} from "@/lib/types";
import { demoRoleCookie } from "./demo";
import { StoreError, type Core, type NoteTarget, type Store } from "./store";

/**
 * Sample data for demo mode (`CRM_DEMO=1`): a small, believable Sésame, built
 * around today's date. It lives in memory and is rebuilt when the server
 * restarts. The rules below copy the database's, loosely: enough to try every
 * screen, not a second source of truth.
 */
type StoredReport = Omit<Report, "client_name" | "companion_name" | "can_edit">;
type Db = Omit<Core, "reports"> & {
  reports: StoredReport[];
  notes: Array<Note & NoteTarget>;
  admins: Array<{ email: string; signedIn: boolean }>;
};

export const demoIds = { staff: "demo-staff", helperUser: "demo-helper", helper: "k1", client: "c1" };

let counter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++counter}`;
const at = (offset: number, time: string) => localToIso(`${addDays(todayIso(), offset)}T${time}`)!;
const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const summaries = [
  "Ménage du séjour et de la cuisine, lessive étendue. Nous avons pris le café ensemble et regardé les photos de ses petits-enfants.",
  "Courses au marché des Halles : légumes, fromage et pain pour la semaine. Rangement des placards au retour.",
  "Repassage et changement des draps. Madame m'a raconté ses années à la bonneterie, un très bon moment.",
  "Préparation de deux repas pour le week-end (pot-au-feu, compote). Vaisselle et sols de la cuisine faits.",
  "Promenade jusqu'au parc des Moulins, une demi-heure à son rythme. Au retour, tri du courrier ensemble.",
  "Ménage de la salle de bain et des vitres du salon. Les plantes sont arrosées.",
  "Accompagnement au rendez-vous chez le coiffeur, rue Émile Zola, puis passage à la poste pour un colis.",
  "Aide pour l'ordinateur : nous avons écrit un e-mail à sa fille et classé les factures du mois.",
];
const serviceSets = [
  ["aide-menagere-repassage"],
  ["aide-aux-courses"],
  ["aide-menagere-repassage", "conversation-lecture"],
  ["preparation-repas"],
  ["promenades-sorties"],
  ["aide-menagere-repassage", "nettoyage-vitres"],
  ["accompagnement-rendez-vous"],
  ["aide-informatique-administrative"],
];

function seed(): Db {
  const companions: Companion[] = [
    { id: "k1", full_name: "Nadia Benali", phone: "06 12 34 56 78", email: "nadia@example.fr", bio: "Aide à domicile depuis douze ans à Troyes. Aime cuisiner et jardiner.", active: true, user_id: demoIds.helperUser },
    { id: "k2", full_name: "Thomas Girard", phone: "06 98 76 54 32", email: "thomas@example.fr", bio: "Ancien libraire, grand lecteur, toujours partant pour une partie de belote.", active: true, user_id: null },
    { id: "k3", full_name: "Claire Morel", phone: "06 55 44 33 22", email: null, bio: null, active: true, user_id: null },
    { id: "k4", full_name: "Hugo Lambert", phone: null, email: "hugo@example.fr", bio: null, active: false, user_id: null },
  ];

  const client = (id: string, values: Partial<Client> & Pick<Client, "full_name">): Client => ({
    id,
    created_at: ago(24 * 200),
    phone: null,
    email: null,
    address: null,
    user_id: null,
    payer_name: null,
    payer_email: null,
    payer_phone: null,
    payer_user_id: null,
    plan: "subscription",
    plan_status: "active",
    plan_started_at: addDays(todayIso(), -120),
    frequency: "weekly",
    encounter_minutes: 60,
    monthly_price: null,
    companion_id: null,
    preferences: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    share_with_payer: false,
    share_reports_with_payer: false,
    offer: "aide-a-domicile",
    access_notes: null,
    locale: "fr",
    ...values,
  });

  const clients: Client[] = [
    client("c1", {
      full_name: "Jeanne Mercier",
      phone: "03 25 00 11 22",
      email: "jeanne.mercier@example.fr",
      address: "84 rue Émile Zola, 10000 Troyes",
      user_id: "demo-client",
      payer_name: "Sophie Mercier",
      payer_email: "sophie.mercier@example.fr",
      payer_phone: "06 11 22 33 44",
      encounter_minutes: 120,
      monthly_price: 520,
      companion_id: "k1",
      preferences: "Aime qu'on prenne le café avant de commencer. Marche lentement, avec une canne.",
      emergency_contact_name: "Sophie Mercier (fille)",
      emergency_contact_phone: "06 11 22 33 44",
      share_with_payer: true,
      share_reports_with_payer: true,
      access_notes: "2e étage sans ascenseur. Sonner deux fois, la clé est chez la gardienne en cas d'absence.",
    }),
    client("c2", {
      full_name: "André Lefèvre",
      phone: "03 25 00 33 44",
      address: "12 boulevard Gambetta, 10000 Troyes",
      offer: "compagnie-hebdomadaire",
      monthly_price: 129,
      companion_id: "k2",
      preferences: "Belote, mots croisés, parler du Tour de France.",
      emergency_contact_name: "Michel Lefèvre (fils)",
      emergency_contact_phone: "06 22 33 44 55",
    }),
    client("c3", {
      full_name: "Lucie Marchand",
      phone: "06 77 88 99 00",
      email: "lucie.marchand@example.fr",
      address: "5 rue de la Paix, 10120 Saint-André-les-Vergers",
      frequency: "twice_weekly",
      encounter_minutes: 90,
      monthly_price: 610,
      companion_id: "k1",
      preferences: "Se déplace en fauteuil. Préfère les passages le matin.",
      emergency_contact_name: "Marc Marchand",
      emergency_contact_phone: "06 44 55 66 77",
      access_notes: "Rez-de-chaussée, digicode 4812.",
    }),
    client("c4", {
      full_name: "Paul Roussel",
      phone: "06 10 20 30 40",
      address: "27 avenue Pasteur, 10000 Troyes",
      offer: "compagnie-ponctuelle",
      plan: "discovery",
      plan_started_at: null,
      frequency: null,
    }),
    client("c5", {
      full_name: "Camille Petit",
      phone: "06 31 41 59 26",
      email: "camille.petit@example.fr",
      address: "3 allée des Tilleuls, 10300 Sainte-Savine",
      frequency: "biweekly",
      encounter_minutes: 120,
      monthly_price: 180,
      companion_id: "k3",
    }),
    client("c6", {
      full_name: "Marcel Dubois",
      phone: "03 25 00 55 66",
      address: "9 rue Voltaire, 10000 Troyes",
      offer: "compagnie-hebdomadaire",
      plan_status: "paused",
      monthly_price: 129,
      companion_id: "k2",
      emergency_contact_name: "Anne Dubois",
      emergency_contact_phone: "06 12 12 12 12",
    }),
    client("c7", {
      full_name: "Odette Garnier",
      phone: "03 25 00 77 88",
      address: "41 rue de Preize, 10000 Troyes",
      monthly_price: 260,
      emergency_contact_name: "Pierre Garnier",
      emergency_contact_phone: "06 90 80 70 60",
    }),
  ];

  const encounters: Encounter[] = [];
  const reports: StoredReport[] = [];
  let n = 0;
  const visit = (
    clientId: string,
    companionId: string | null,
    offset: number,
    time: string,
    minutes: number,
    activity: string,
    report: "yes" | "no" | "draft" | "flag" = "yes",
    status?: Encounter["status"],
  ) => {
    const starts = at(offset, time);
    const past = new Date(starts).getTime() < Date.now();
    const id = `e${++n}`;
    const state = status ?? (past && offset < 0 ? "completed" : "scheduled");
    encounters.push({
      id,
      client_id: clientId,
      companion_id: companionId,
      starts_at: starts,
      duration_minutes: minutes,
      activity,
      meeting_place: null,
      status: state,
      actual_minutes: state === "completed" ? minutes + (n % 3) * 5 : null,
    });
    if (state !== "completed" || report === "no") return;
    const published = report !== "draft";
    reports.push({
      id: `r${n}`,
      created_at: at(offset, "18:00"),
      updated_at: at(offset, "18:00"),
      client_id: clientId,
      encounter_id: id,
      companion_id: companionId,
      visit_date: dayOf(starts),
      duration_minutes: minutes,
      services: serviceSets[n % serviceSets.length],
      mood: report === "flag" ? "tired" : n % 5 === 0 ? "very_good" : "good",
      summary:
        report === "flag"
          ? "Ménage et repas préparés. Madame était fatiguée aujourd'hui et a très peu mangé à midi."
          : summaries[n % summaries.length],
      internal_note:
        report === "flag"
          ? "Elle m'a dit avoir mal dormi toute la semaine. Peut-être prévenir sa fille ?"
          : n % 6 === 0
            ? "Le produit pour les sols est presque fini, à racheter."
            : null,
      needs_attention: report === "flag",
      attention_handled_at: null,
      status: published ? "published" : "draft",
      published_at: published ? at(offset, "18:00") : null,
    });
  };

  // Jeanne Mercier: every week for four months, with Nadia.
  for (let week = 16; week >= 1; week--) visit("c1", "k1", -7 * week + 1, "09:30", 120, "Ménage et courses", week === 1 ? "flag" : "yes");
  visit("c1", "k1", 0, "09:30", 120, "Ménage et courses");
  for (let week = 1; week <= 3; week++) visit("c1", "k1", 7 * week + 1, "09:30", 120, "Ménage et courses");
  // André Lefèvre: company, every week with Thomas. One report is missing.
  for (let week = 6; week >= 1; week--) visit("c2", "k2", -7 * week + 3, "15:00", 60, "Visite et jeux", week === 2 ? "no" : "yes");
  visit("c2", "k2", -1, "15:00", 60, "Visite et jeux", "no", "scheduled");
  for (let week = 1; week <= 2; week++) visit("c2", "k2", 7 * week - 4, "15:00", 60, "Visite et jeux");
  // Lucie Marchand: twice a week with Nadia.
  for (let week = 4; week >= 1; week--) {
    visit("c3", "k1", -7 * week + 2, "10:00", 90, "Ménage", week === 1 ? "draft" : "yes");
    visit("c3", "k1", -7 * week + 5, "10:00", 90, "Repas et courses");
  }
  visit("c3", "k1", 0, "16:00", 90, "Repas et courses");
  visit("c3", "k1", 2, "10:00", 90, "Ménage");
  visit("c3", "k1", 5, "10:00", 90, "Repas et courses");
  // Camille Petit: every two weeks with Claire.
  visit("c5", "k3", -18, "14:00", 120, "Ménage", "yes");
  visit("c5", "k3", -4, "14:00", 120, "Ménage", "yes", "cancelled_client");
  visit("c5", "k3", 10, "14:00", 120, "Ménage");
  // Paul Roussel: a first meeting, nobody assigned yet.
  visit("c4", null, 3, "11:00", 60, "Première rencontre");

  const lead = (id: string, values: Partial<Lead> & Pick<Lead, "full_name" | "status" | "created_at">): Lead => ({
    id,
    fit: "qualified",
    locale: "fr",
    requester_type: "self",
    phone: "06 00 00 00 00",
    email: null,
    contact_method: "phone",
    beneficiary_name: null,
    beneficiary_aware: null,
    activities: ["aide-menagere-repassage"],
    activity_other: null,
    zone: "troyes",
    mobility: "independent",
    rhythm: "weekly",
    offer: "aide-a-domicile",
    time_prefs: ["morning"],
    message: null,
    source: "google",
    client_id: null,
    ...values,
  });
  const leads: Lead[] = [
    lead("l1", {
      full_name: "Isabelle Fournier",
      status: "new",
      created_at: ago(3),
      requester_type: "family",
      beneficiary_name: "Raymonde Fournier",
      beneficiary_aware: true,
      phone: "06 45 45 45 45",
      email: "isabelle.fournier@example.fr",
      activities: ["aide-menagere-repassage", "aide-aux-courses", "preparation-repas"],
      message: "Ma mère sort de l'hôpital vendredi, nous cherchons quelqu'un deux matins par semaine.",
      rhythm: "twice_weekly",
    }),
    lead("l2", {
      full_name: "Gérard Blanc",
      status: "new",
      created_at: ago(52),
      phone: "03 25 11 22 33",
      offer: "compagnie-hebdomadaire",
      activities: ["jeux-de-societe", "promenades-sorties"],
      contact_method: "phone",
      time_prefs: ["afternoon"],
    }),
    lead("l3", {
      full_name: "Nathalie Perrin",
      status: "contacted",
      created_at: ago(24 * 4),
      email: "nathalie.perrin@example.fr",
      contact_method: "email",
      activities: ["jardinage"],
      rhythm: "once",
      source: null,
    }),
    lead("l4", {
      full_name: "Paul Roussel",
      status: "discovery_booked",
      created_at: ago(24 * 6),
      offer: "compagnie-ponctuelle",
      activities: ["conversation-lecture"],
      client_id: "c4",
      rhythm: "once",
    }),
    lead("l5", {
      full_name: "Monique Henry",
      status: "waitlist",
      fit: "waitlist",
      created_at: ago(24 * 9),
      zone: "aube",
      activities: ["transport-accompagne"],
    }),
    lead("l6", {
      full_name: "Sophie Mercier",
      status: "subscribed",
      created_at: ago(24 * 130),
      requester_type: "family",
      beneficiary_name: "Jeanne Mercier",
      beneficiary_aware: true,
      email: "sophie.mercier@example.fr",
      client_id: "c1",
    }),
    lead("l7", { full_name: "Denis Colin", status: "lost", created_at: ago(24 * 20), fit: "review", mobility: "assisted" }),
  ];

  const requests: ClientRequest[] = [
    { id: "q1", created_at: ago(24 * 3), client_id: "c1", kind: "reschedule", preferred_time: "Mercredi matin plutôt que mardi", message: "J'ai un rendez-vous chez le dentiste mardi prochain.", status: "open" },
    { id: "q2", created_at: ago(5), client_id: "c2", kind: "book", preferred_time: "Samedi après-midi", message: "Pour aller voir l'exposition à la Maison de l'Outil.", status: "open" },
    { id: "q3", created_at: ago(24 * 15), client_id: "c3", kind: "other", preferred_time: null, message: "Changement de digicode.", status: "done" },
  ];

  const today = todayIso();
  const task = (id: string, title: string, due: string | null, extra: Partial<Task> = {}): Task => ({
    id,
    created_at: ago(48),
    title,
    due,
    done: false,
    done_at: null,
    client_id: null,
    lead_id: null,
    ...extra,
  });
  const tasks: Task[] = [
    task("t1", "Rappeler Sophie Mercier au sujet du changement de jour", addDays(today, -2), { client_id: "c1" }),
    task("t2", "Envoyer le devis à Nathalie Perrin (jardinage)", today, { lead_id: "l3" }),
    task("t3", "Trouver un intervenant pour Odette Garnier", today, { client_id: "c7" }),
    task("t4", "Préparer l'attestation fiscale annuelle des clients", addDays(today, 5)),
    task("t5", "Appeler Claire Morel pour son planning de janvier", addDays(today, 3)),
    task("t6", "Mettre à jour la fiche Google Business", null),
    task("t7", "Racheter des gants et des produits d'entretien", addDays(today, -6), { done: true, done_at: ago(24 * 5) }),
  ];

  const notes: Db["notes"] = [
    { id: "n1", created_at: ago(24 * 2), body: "Sa fille préfère être prévenue par SMS en cas de changement.", client_id: "c1" },
    { id: "n2", created_at: ago(24 * 40), body: "Premier rendez-vous très positif, souhaite garder la même intervenante.", client_id: "c1" },
    { id: "n3", created_at: ago(24 * 3), body: "Laissé un message vocal, à rappeler jeudi.", lead_id: "l3" },
  ];

  return {
    clients,
    companions,
    leads,
    tasks,
    requests,
    encounters,
    reports,
    notes,
    dismissed: [],
    admins: [
      { email: "julien@example.fr", signedIn: true },
      { email: "comptabilite@example.fr", signedIn: false },
    ],
  };
}

const globals = globalThis as { __sesameDemo?: Db };
const db = () => (globals.__sesameDemo ??= seed());

async function isHelper() {
  return (await cookies()).get(demoRoleCookie)?.value === "helper";
}

function card(client: Client): ClientCard {
  const { id, full_name, phone, address, access_notes, preferences, emergency_contact_name, emergency_contact_phone, offer } = client;
  return { id, full_name, phone, address, access_notes, preferences, emergency_contact_name, emergency_contact_phone, offer };
}

/** Clients the demo helper visits: their regular ones, and anyone seen in the last three months. */
function helperClientIds() {
  const d = db();
  const limit = Date.now() - 90 * 86_400_000;
  return new Set([
    ...d.clients.filter((c) => c.companion_id === demoIds.helper).map((c) => c.id),
    ...d.encounters
      .filter((e) => e.companion_id === demoIds.helper && new Date(e.starts_at).getTime() > limit)
      .map((e) => e.client_id),
  ]);
}

const hasReport = (encounterId: string) => db().reports.some((r) => r.encounter_id === encounterId);

function find<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((row) => row.id === id);
  if (!item) throw new StoreError("Cet élément n'existe plus.");
  return item;
}

export const demoStore: Store = {
  async whoami() {
    return (await isHelper())
      ? { role: "client", full_name: "Nadia Benali", companion_id: demoIds.helper }
      : { role: "staff", full_name: "Julien", companion_id: null };
  },

  async core() {
    const d = db();
    return { ...d, reports: d.reports };
  },

  async clientEncounters(clientId) {
    return db()
      .encounters.filter((e) => e.client_id === clientId)
      .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  },

  async clientRequests(clientId) {
    return db().requests.filter((r) => r.client_id === clientId);
  },

  async notes(target) {
    return db()
      .notes.filter((n) => (target.client_id ? n.client_id === target.client_id : n.lead_id === target.lead_id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async stats(sinceIso) {
    const d = db();
    const now = new Date().toISOString();
    return {
      encounters: d.encounters.filter((e) => e.starts_at >= sinceIso && e.starts_at <= now),
      reports: d.reports.filter((r) => r.visit_date >= sinceIso.slice(0, 10)),
    };
  },

  async audience() {
    const days = Array.from({ length: 30 }, (_, i) => {
      const visitors = 14 + ((i * 7) % 11) + (i % 7 === 5 || i % 7 === 6 ? -6 : 4);
      return { day: addDays(todayIso(), i - 29), visitors, leads: i % 6 === 2 ? 1 : 0 };
    });
    const visitors = days.reduce((sum, day) => sum + day.visitors, 0);
    return {
      since: ago(24 * 60),
      visitors,
      pageviews: Math.round(visitors * 2.4),
      depths: [96, 81, 70, 62, 55, 41, 33, 21, 5],
      days,
      pages: [
        { path: "/", visitors: 301, views: 388 },
        { path: "/aide-a-domicile", visitors: 164, views: 201 },
        { path: "/compagnie", visitors: 88, views: 104 },
        { path: "/aide-a-domicile/aide-menagere-repassage", visitors: 61, views: 70 },
        { path: "/contact", visitors: 96, views: 118 },
        { path: "/aide-a-domicile-personnes-agees", visitors: 47, views: 52 },
      ],
      sources: [
        { source: "google", visitors: 318, forms: 64, leads: 4 },
        { source: "", visitors: 122, forms: 21, leads: 1 },
        { source: "facebook", visitors: 41, forms: 9, leads: 0 },
        { source: "pagesjaunes.fr", visitors: 18, forms: 2, leads: 0 },
      ],
      devices: { mobile: 338, desktop: 161 },
      leads: { new: 2, contacted: 1, discovery_booked: 1, waitlist: 1 },
    };
  },

  async admins() {
    return db().admins;
  },

  async reports(query) {
    const d = db();
    const helper = await isHelper();
    const mine = helper ? helperClientIds() : null;
    const list = d.reports
      .filter((r) => !query.id || r.id === query.id)
      .filter((r) => !query.clientId || r.client_id === query.clientId)
      .filter((r) => !query.companionId || r.companion_id === query.companionId)
      .filter((r) => !query.flagged || (r.needs_attention && !r.attention_handled_at))
      .filter((r) => !mine || r.companion_id === demoIds.helper || (r.status === "published" && mine.has(r.client_id)))
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date) || b.created_at.localeCompare(a.created_at));
    const offset = query.offset ?? 0;
    return {
      total: list.length,
      items: list.slice(offset, offset + (query.limit ?? 20)).map((r) => ({
        ...r,
        client_name: d.clients.find((c) => c.id === r.client_id)?.full_name ?? "",
        companion_name: d.companions.find((k) => k.id === r.companion_id)?.full_name ?? null,
        can_edit: !helper || r.companion_id === demoIds.helper,
      })),
    };
  },

  async agenda() {
    if (!(await isHelper())) return null;
    const d = db();
    const dayStart = localToIso(`${todayIso()}T00:00`)!;
    const now = new Date().toISOString();
    const mine = d.encounters.filter((e) => e.companion_id === demoIds.helper && (e.status === "scheduled" || e.status === "completed"));
    const ids = helperClientIds();
    const agenda: Agenda = {
      companion: { id: demoIds.helper, full_name: "Nadia Benali" },
      upcoming: mine
        .filter((e) => e.starts_at >= dayStart && e.starts_at < new Date(Date.now() + 30 * 86_400_000).toISOString())
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .map((e) => ({ ...e, has_report: hasReport(e.id), client: card(find(d.clients, e.client_id)) })),
      to_report: mine
        .filter((e) => e.starts_at <= now && e.starts_at > new Date(Date.now() - 30 * 86_400_000).toISOString() && !hasReport(e.id))
        .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
        .map((e) => ({ ...e, client: { id: e.client_id, full_name: find(d.clients, e.client_id).full_name } })),
      clients: d.clients
        .filter((c) => ids.has(c.id))
        .map((c) => ({
          id: c.id,
          full_name: c.full_name,
          address: c.address,
          phone: c.phone,
          regular: c.companion_id === demoIds.helper,
          next_at:
            mine.filter((e) => e.client_id === c.id && e.status === "scheduled" && e.starts_at >= now).map((e) => e.starts_at).sort()[0] ?? null,
          last_report_on:
            d.reports.filter((r) => r.client_id === c.id && r.status === "published").map((r) => r.visit_date).sort().at(-1) ?? null,
        })),
    };
    return agenda;
  },

  async helperClient(clientId) {
    if (!(await isHelper()) || !helperClientIds().has(clientId)) return null;
    const d = db();
    return {
      ...card(find(d.clients, clientId)),
      encounters: d.encounters
        .filter((e) => e.client_id === clientId && e.companion_id === demoIds.helper)
        .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
        .slice(0, 30)
        .map((e) => ({ ...e, has_report: hasReport(e.id) })),
    };
  },

  async myAccount() {
    const d = db();
    const c = find(d.clients, demoIds.client);
    const companion = d.companions.find((k) => k.id === c.companion_id);
    const record: AccountRecord = {
      id: c.id,
      relation: "beneficiary",
      full_name: c.full_name,
      plan: c.plan,
      plan_status: c.plan_status,
      frequency: c.frequency,
      encounter_minutes: c.encounter_minutes,
      monthly_price: c.monthly_price,
      share_with_payer: c.share_with_payer,
      share_reports_with_payer: c.share_reports_with_payer,
      companion: companion ? { full_name: companion.full_name, bio: companion.bio } : null,
      details: {
        phone: c.phone,
        preferences: c.preferences,
        emergency_contact_name: c.emergency_contact_name,
        emergency_contact_phone: c.emergency_contact_phone,
        has_payer: Boolean(c.payer_name || c.payer_email),
      },
      encounters: d.encounters
        .filter((e) => e.client_id === c.id)
        .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
        .map((e) => ({ ...e, companion_name: d.companions.find((k) => k.id === e.companion_id)?.full_name ?? null })),
      requests: d.requests.filter((r) => r.client_id === c.id),
    };
    return { records: [record], failed: false };
  },

  async myReports(clientId, limit, offset) {
    const d = db();
    const list = d.reports
      .filter((r) => r.client_id === clientId && r.status === "published")
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date));
    return {
      total: list.length,
      items: list.slice(offset, offset + limit).map((r) => ({
        id: r.id,
        visit_date: r.visit_date,
        duration_minutes: r.duration_minutes,
        services: r.services,
        mood: r.mood,
        summary: r.summary,
        companion_name: d.companions.find((k) => k.id === r.companion_id)?.full_name ?? null,
      })),
    };
  },

  async saveClient(id, values) {
    const d = db();
    if (id) {
      Object.assign(find(d.clients, id), values);
      return id;
    }
    const created: Client = {
      ...find(d.clients, "c4"),
      id: newId("c"),
      created_at: new Date().toISOString(),
      full_name: "",
      phone: null,
      email: null,
      address: null,
      plan: "none",
      offer: null,
      companion_id: null,
      ...values,
    };
    d.clients.push(created);
    return created.id;
  },

  async convertLead(id) {
    const d = db();
    const lead = find(d.leads, id);
    if (lead.client_id) return lead.client_id;
    const forSelf = lead.requester_type === "self";
    const clientId = await demoStore.saveClient(null, {
      full_name: forSelf ? lead.full_name : (lead.beneficiary_name ?? lead.full_name),
      phone: forSelf ? lead.phone : null,
      email: forSelf ? lead.email : null,
      payer_name: forSelf ? null : lead.full_name,
      payer_phone: forSelf ? null : lead.phone,
      payer_email: forSelf ? null : lead.email,
      plan: "discovery",
      offer: lead.offer && lead.offer !== "unsure" ? lead.offer : null,
    });
    lead.client_id = clientId;
    if (lead.status === "new" || lead.status === "contacted") lead.status = "discovery_booked";
    return clientId;
  },

  async setLeadStatus(id, status) {
    find(db().leads, id).status = status;
  },

  async addNote(target, body) {
    db().notes.push({ id: newId("n"), created_at: new Date().toISOString(), body, ...target });
  },

  async addEncounters(list) {
    for (const row of list) {
      db().encounters.push({ ...row, id: newId("e"), status: "scheduled", actual_minutes: null });
    }
  },

  async updateEncounter(id, patch) {
    Object.assign(find(db().encounters, id), patch);
  },

  async deleteEncounter(id) {
    const d = db();
    d.encounters = d.encounters.filter((e) => e.id !== id);
  },

  async saveCompanion(id, values) {
    const d = db();
    if (id) {
      Object.assign(find(d.companions, id), values);
      return id;
    }
    const created: Companion = { id: newId("k"), full_name: "", phone: null, email: null, bio: null, active: true, user_id: null, ...values };
    d.companions.push(created);
    return created.id;
  },

  async closeRequest(id) {
    find(db().requests, id).status = "done";
  },

  async addTask(values) {
    db().tasks.push({ id: newId("t"), created_at: new Date().toISOString(), done: false, done_at: null, ...values });
  },

  async setTaskDone(id, isDone) {
    Object.assign(find(db().tasks, id), { done: isDone, done_at: isDone ? new Date().toISOString() : null });
  },

  async deleteTask(id) {
    const d = db();
    d.tasks = d.tasks.filter((t) => t.id !== id);
  },

  async dismissAlert(key) {
    const d = db();
    if (!d.dismissed.includes(key)) d.dismissed = [...d.dismissed, key];
  },

  async restoreAlert(key) {
    const d = db();
    d.dismissed = d.dismissed.filter((k) => k !== key);
  },

  async saveReport(input) {
    const d = db();
    const helper = await isHelper();
    const now = new Date().toISOString();
    if (!input.summary.trim()) throw new StoreError("Écrivez le rapport avant de l'enregistrer.");

    if (input.id) {
      const report = find(d.reports, input.id);
      if (helper && report.companion_id !== demoIds.helper) throw new StoreError("Vous n'avez pas le droit de faire cela.");
      Object.assign(report, {
        visit_date: input.visitDate ?? report.visit_date,
        duration_minutes: input.durationMinutes,
        services: input.services,
        mood: input.mood,
        summary: input.summary,
        internal_note: input.internalNote,
        attention_handled_at: input.needsAttention && report.needs_attention ? report.attention_handled_at : null,
        needs_attention: input.needsAttention,
        companion_id: !helper && input.companionId ? input.companionId : report.companion_id,
        status: input.publish ? "published" : "draft",
        published_at: input.publish ? (report.published_at ?? now) : null,
        updated_at: now,
      });
      return report.id;
    }

    const encounter = input.encounterId ? find(d.encounters, input.encounterId) : null;
    if (encounter && hasReport(encounter.id)) throw new StoreError("Un rapport existe déjà pour cette intervention.");
    if (encounter && helper && encounter.companion_id !== demoIds.helper) throw new StoreError("Vous n'avez pas le droit de faire cela.");
    const clientId = encounter?.client_id ?? input.clientId;
    if (!clientId) throw new StoreError("Choisissez le client.");
    if (helper && !helperClientIds().has(clientId)) throw new StoreError("Vous n'avez pas le droit de faire cela.");

    const report: StoredReport = {
      id: newId("r"),
      created_at: now,
      updated_at: now,
      client_id: clientId,
      encounter_id: encounter?.id ?? null,
      companion_id: helper ? demoIds.helper : (input.companionId ?? encounter?.companion_id ?? null),
      visit_date: input.visitDate ?? (encounter ? dayOf(encounter.starts_at) : todayIso()),
      duration_minutes: input.durationMinutes ?? encounter?.duration_minutes ?? null,
      services: input.services,
      mood: input.mood as StoredReport["mood"],
      summary: input.summary,
      internal_note: input.internalNote,
      needs_attention: input.needsAttention,
      attention_handled_at: null,
      status: input.publish ? "published" : "draft",
      published_at: input.publish ? now : null,
    };
    d.reports.push(report);
    if (encounter && encounter.status === "scheduled" && encounter.starts_at <= now) {
      encounter.status = "completed";
      encounter.actual_minutes ??= input.durationMinutes;
    }
    return report.id;
  },

  async deleteReport(id) {
    const d = db();
    d.reports = d.reports.filter((r) => r.id !== id);
  },

  async handleAttention(id) {
    find(db().reports, id).attention_handled_at = new Date().toISOString();
  },

  async setStaff(email, staff) {
    const d = db();
    if (!staff && email === d.admins[0].email) throw new StoreError("Vous ne pouvez pas retirer votre propre accès.");
    d.admins = d.admins.filter((a) => a.email !== email);
    if (staff) d.admins.push({ email, signedIn: false });
  },
};
