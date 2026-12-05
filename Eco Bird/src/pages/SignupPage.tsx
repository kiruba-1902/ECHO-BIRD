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
  User,
} from "lucide-react";
import {
  AuthShell,
  GoogleAuthButton,
  OrContinueDivider,
} from "@/components/AuthShell";
import { initiateGoogleOAuth, registerAccount } from "@/services/authService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (fullName.trim().length < 2) {
      setFeedback({ type: "error", message: "Please enter your full name." });
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setFeedback({
        type: "error",
        message: "Please enter a valid work email address.",
      });
      return;
    }

    if (password.length < 8) {
      setFeedback({
        type: "error",
        message: "Password must be at least 8 characters long.",
      });
      return;
    }

    if (password !== confirmPassword) {
      setFeedback({
        type: "error",
        message: "Passwords do not match. Please verify and try again.",
      });
      return;
    }

    setIsSubmitting(true);
    const result = await registerAccount({
      fullName: fullName.trim(),
      email: trimmedEmail,
      password,
    });
    setIsSubmitting(false);

    setFeedback({
      type: result.ok ? "success" : "error",
      message: result.message,
    });
  };

  const handleGoogleSignUp = () => {
    setFeedback(null);
    const result = initiateGoogleOAuth();
    if (!result.ok) {
      setFeedback({ type: "error", message: result.message });
    }
  };

  return (
    <AuthShell
      heading="Create Your Eco Bird Account"
      subtitle="Set up your workspace to connect organizational knowledge and AI intelligence."
      footer={
        <span>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
          >
            Sign In
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-name"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Full Name
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <User className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="signup-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
        </div>

        {/* Work Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Work Email
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <Mail className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your work email"
              autoComplete="email"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-password"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Password
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <Lock className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password (min. 8 characters)"
              autoComplete="new-password"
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

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-confirm"
            className="block text-xs font-medium text-[#CBD5E1]"
          >
            Confirm Password
          </label>
          <div className="flex items-center rounded-xl border border-[#252B3B] bg-[#080B16]/80 px-3.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20">
            <Lock className="h-4 w-4 text-[#64748B] shrink-0" />
            <input
              id="signup-confirm"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              autoComplete="new-password"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="text-[#64748B] hover:text-white transition-colors"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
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
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <OrContinueDivider />
      <GoogleAuthButton onClick={handleGoogleSignUp} disabled={isSubmitting} />
    </AuthShell>
  );
}
