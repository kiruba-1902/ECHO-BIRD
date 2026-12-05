import React, { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  AuthUserProfile,
  getActiveSession,
  getSupabaseClient,
  isSupabaseAuthConfigured,
  mapSupabaseUser,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
} from "@/services/authService";

interface AuthContextValue {
  user: AuthUserProfile | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseAuthConfigured);

  useEffect(() => {
    if (!isSupabaseAuthConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;
    void getActiveSession().then((initialSession) => {
      if (!mounted) return;
      setSession(initialSession);
      setUser(mapSupabaseUser(initialSession?.user ?? null));
      setLoading(false);
    });

    const { data } = getSupabaseClient().auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        setUser(mapSupabaseUser(nextSession?.user ?? null));
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const data = await signInWithEmail(email, password);
    setSession(data.session ?? null);
    setUser(mapSupabaseUser(data.user ?? data.session?.user ?? null));
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const data = await signUpWithEmail(email, password, fullName);
    if (data.session) {
      setSession(data.session);
      setUser(mapSupabaseUser(data.user ?? data.session.user ?? null));
    }
    return {
      needsEmailConfirmation: !data.session,
    };
  };

  const signOut = async () => {
    await signOutUser();
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured: isSupabaseAuthConfigured,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
