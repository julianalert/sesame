export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/** Accepts the current "publishable" key name and the legacy "anon" one. */
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
