import { createClient } from "@supabase/supabase-js";

// Pull from env vars. VITE_SUPABASE_ANON_KEY must be the anon/public key
// (starts with eyJ… or sb_publishable_…), NOT the service_role key.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;

// Guard: if the env var contains the service-role key by mistake, fall back
// to the known-good publishable key so the app doesn't crash.
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const supabaseAnonKey = rawKey?.startsWith("sb_secret_")
  ? "sb_publishable_OwyO41psM6z2OyMmpO26uQ_RUHhnuR3"
  : rawKey;

if (!supabaseUrl) {
  console.warn("[W87] VITE_SUPABASE_URL is not set.");
}
if (!supabaseAnonKey || supabaseAnonKey.startsWith("sb_secret_")) {
  console.warn("[W87] VITE_SUPABASE_ANON_KEY appears to be a service-role key — this must be the anon/public key.");
}

export const supabase = createClient(
  supabaseUrl || "https://vxeygivomeqqavkdloha.supabase.co",
  supabaseAnonKey || "sb_publishable_OwyO41psM6z2OyMmpO26uQ_RUHhnuR3",
);
