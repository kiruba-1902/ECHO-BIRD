import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { MemoraLogo } from "@/assets/MemoraLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function SignupPage() {
  const { signUp, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError("Enter your full name, email, and a password of at least 8 characters.");
      return;
    }

    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const result = await signUp(email, password, fullName);
      if (result.needsEmailConfirmation) {
        setNotice(
          "Account created. Check your inbox to confirm your email address, then sign in."
        );
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create account."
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
              Join Eco Bird
            </h1>
            <p className="text-xs text-text-muted">
              Create your private LAN workspace account
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="block text-xs font-medium text-text-muted">
              Full Name
            </label>
            <div className="relative">
              <User className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-border-subtle bg-bg-base pl-9 pr-3 py-2.5 text-sm text-text-main placeholder:text-text-muted/60 focus:border-primary/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="block text-xs font-medium text-text-muted">
              Work Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="signup-email"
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
            <label htmlFor="signup-password" className="block text-xs font-medium text-text-muted">
              Password (minimum 8 characters)
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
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
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
