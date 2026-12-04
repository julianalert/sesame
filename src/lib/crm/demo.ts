/**
 * Demo mode: the admin space and the client space run on sample data kept in
 * memory, without Supabase and without signing in. Only on a developer's
 * machine (`CRM_DEMO=1 npm run dev`), never on the live site.
 */
export const isDemo = process.env.CRM_DEMO === "1" && process.env.NODE_ENV !== "production";

/** Cookie that says who the demo is seen as: an administrator or a home helper. */
export const demoRoleCookie = "crm-demo-role";
