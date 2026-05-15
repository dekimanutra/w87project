import { supabase } from "./supabase";

let _currentToken: string | null = null;

supabase.auth.getSession().then(({ data }) => {
  _currentToken = data.session?.access_token ?? null;
});

supabase.auth.onAuthStateChange((_event, session) => {
  _currentToken = session?.access_token ?? null;
});

export function getAuthToken(): string | null {
  return _currentToken;
}
