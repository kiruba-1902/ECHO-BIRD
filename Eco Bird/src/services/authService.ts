import { createClient, type Session, type SupabaseClient, type User } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const isSupabaseAuthConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let browserClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseAuthConfigured) {
    throw new Error(
      "Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Eco Bird/.env.local."
    );
  }
  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return browserClient;
}

export interface AuthUserProfile {
  id: string;
  email: string;
  fullName: string;
}

export function mapSupabaseUser(user: User | null): AuthUserProfile | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName = meta.full_name ?? meta.name;
  const email = user.email ?? "";
  const fullName =
    typeof rawName === "string" && rawName.trim()
      ? rawName.trim()
      : email.split("@")[0] || "Team Member";
  return {
    id: user.id,
    email,
    fullName,
  };
}

export async function getActiveSession(): Promise<Session | null> {
  if (!isSupabaseAuthConfigured) return null;
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) return null;
  return data.session;
}

export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  if (!isSupabaseAuthConfigured) return null;
  const client = getSupabaseClient();
  if (forceRefresh) {
    const { data, error } = await client.auth.refreshSession();
    if (error || !data.session?.access_token) return null;
    return data.session.access_token;
  }
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.access_token) return null;
  return data.session.access_token;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
) {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
    },
  });
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function signOutUser(): Promise<void> {
  if (!isSupabaseAuthConfigured) return;
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}
