import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import {
  AuthShell,
  GoogleAuthButton,
  OrContinueDivider,
} from "@/components/AuthShell";
import { initiateGoogleOAuth, loginWithEmail } from "@/services/authService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFeedback({ type: "error", message: "Email address is required." });
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFeedback({
        type: "error",
        message: "Please enter a valid email address.",
      });
      return;
    }
    if (!password) {
      setFeedback({ type: "error", message: "Password is required." });
      return;
    }
    if (password.length < 6) {
      setFeedback({
        type: "error",
        message: "Password must be at least 6 characters.",
      });
      return;
    }

    setIsSubmitting(true);
    const result = await loginWithEmail({
      email: trimmedEmail,
      password,
      rememberMe,
    });
    setIsSubmitting(false);

    setFeedback({
      type: result.ok ? "success" : "error",
      message: result.message,
    });
  };

  const handleGoogleSignIn = () => {
    setFeedback(null);
    const result = initiateGoogleOAuth();
    if (!result.ok) {
      setFeedback({ type: "error", message: result.message });
    }
  };

  return (
    <AuthShell
      heading="Welcome Back to Eco Bird"
      subtitle="Sign in to access your organization's connected knowledge and AI assistant."
      footer={
        <span>
          Don&apos;t have an account?{" "}
          <Link
            to="/signup"
            className="font-medium text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
          >
            Create Account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Email Address */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Email Address
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <Mail className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Password
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <Lock className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-[#64748B] hover:text-white transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between pt-0.5 text-xs">
          <label className="inline-flex items-center gap-2 text-[#94A3B8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#252B3B] bg-[#080B16] accent-[#8B5CF6]"
            />
            <span>Remember Me</span>
          </label>

          <Link
            to="/forgot-password"
            className="font-medium text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
          >
            Forgot Password?
          </Link>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            role="alert"
            className={
              feedback.type === "error"
                ? "flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                : "flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
            }
          >
            {feedback.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            )}
            <span className="leading-relaxed">{feedback.message}</span>
          </div>
        )}

        {/* Primary Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] px-4 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(139,92,246,0.5)] transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <OrContinueDivider />
      <GoogleAuthButton onClick={handleGoogleSignIn} disabled={isSubmitting} />
    </AuthShell>
  );
}
