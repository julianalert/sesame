/**
 * Paths of the admin space, as the browser sees them on admin.allosesame.com.
 * The pages live in `src/app/admin`; `src/proxy.ts` maps one onto the other.
 */
export const crm = {
  home: "/",
  login: "/connexion",
  alerts: "/alertes",
  tasks: "/taches",
  planning: "/planning",
  reports: "/rapports",
  newReport: "/rapports/nouveau",
  leads: "/demandes",
  clients: "/clients",
  helpers: "/intervenants",
  stats: "/statistiques",
  audience: "/audience",
  team: "/equipe",
} as const;

export const clientPath = (id: string) => `${crm.clients}/${id}`;
export const leadPath = (id: string) => `${crm.leads}/${id}`;
export const helperPath = (id: string) => `${crm.helpers}/${id}`;
export const reportPath = (id: string) => `${crm.reports}/${id}`;
export const newReportPath = (params: { intervention?: string; client?: string } = {}) => {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  return query ? `${crm.newReport}?${query}` : crm.newReport;
};
