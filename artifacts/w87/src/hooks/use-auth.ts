import { useState, useEffect } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

async function ensureProfile(user: User, token: string) {
  const username = (user.user_metadata?.username || user.email?.split("@")[0] || `user_${user.id.slice(0, 8)}`).toLowerCase();
  const displayName = user.user_metadata?.displayName || username;
  const avatarUrl = user.user_metadata?.avatarUrl || undefined;

  try {
    await fetch("/api/users/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: user.id, username, displayName, avatarUrl }),
    });
  } catch {
    // silently fail — will retry on next auth state change
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await ensureProfile(session.user, session.access_token);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      // Only auto-register on new sign-ins, not token refresh
      if ((event === "SIGNED_IN" || event === "USER_UPDATED") && session?.user) {
        await ensureProfile(session.user, session.access_token);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, session, loading };
}
