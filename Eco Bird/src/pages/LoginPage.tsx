import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { MemoraLogo } from "@/assets/MemoraLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    ((location.state as { from?: string } | null)?.from) || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sign in. Check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-text-main flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-bg-card p-6 sm:p-8 shadow-card space-y-6">
        <div className="flex items-center gap-3">
          <MemoraLogo className="h-10 w-10 shrink-0" />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-text-main">
              Eco Bird Workspace
            </h1>
            <p className="text-xs text-text-muted">
              Sign in with your individual team account
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Documents, RAG queries, and storage remain private to your account.</span>
        </div>

        {!isConfigured && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Supabase Auth is not configured. Set <code>VITE_SUPABASE_URL</code> and{" "}
              <code>VITE_SUPABASE_ANON_KEY</code> in <code>Eco Bird/.env.local</code>.
            </span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-text-muted">
              Work Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@company.local"
                className="w-full rounded-xl border border-border-subtle bg-bg-base pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-text-muted">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-border-subtle bg-bg-base pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/60 focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full bg-gradient-to-r from-primary to-secondary"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-text-muted">
          New team member?{" "}
          <Link to="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
