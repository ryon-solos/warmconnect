/**
 * Supabase is intentionally optional in this demo build.
 *
 * No project credentials are bundled with the repository, so WarmConnect runs
 * against a clearly-labelled localStorage adapter. This module exposes the
 * configuration check and a single documented integration point so a real
 * deployment can replace the local adapter without inventing backend state.
 *
 * See README.md → "Environment and optional Supabase" for integration notes.
 */
export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL ?? "",
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? "",
};

export const isSupabaseConfigured =
  supabaseConfig.url.length > 0 && supabaseConfig.anonKey.length > 0;

/**
 * Even if environment values are supplied, this build does not silently pretend
 * a backend is connected — the local demo adapter remains authoritative until
 * the authenticated API layer is implemented and verified.
 */
export const dataMode = "local-demo" as const;
