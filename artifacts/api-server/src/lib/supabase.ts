import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables");
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = Buffer.from(payload, "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export async function verifySupabaseToken(token: string) {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  const userId = payload.sub as string | undefined;
  const exp = payload.exp as number | undefined;

  if (!userId) return null;

  if (exp && Date.now() / 1000 > exp) {
    console.error("[verifySupabaseToken] token expired");
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data.user) {
    console.error("[verifySupabaseToken] admin.getUserById error:", error?.message);
    return null;
  }

  return data.user;
}
