import React from "react";
import { motion } from "framer-motion";
import { MemoraLogo } from "@/assets/MemoraLogo";

interface AuthShellProps {
  heading: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({ heading, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative min-h-screen w-full bg-[#080B16] text-white flex flex-col items-center justify-center px-4 py-10 overflow-hidden">
      {/* Subtle ambient purple glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-1/4 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8B5CF6]/15 blur-[130px]" />
        <div className="absolute left-1/2 bottom-0 h-[300px] w-[520px] -translate-x-1/2 rounded-full bg-[#6366F1]/10 blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative z-10 w-full max-w-[500px]"
      >
        {/* Top ECO BIRD Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex items-center gap-2.5 mb-2">
            <MemoraLogo className="h-9 w-9" />
            <span className="text-xl font-bold tracking-tight text-white">
              ECO BIRD
            </span>
          </div>
          <p className="text-xs font-medium tracking-wide text-[#94A3B8]">
            Your Organization&apos;s Intelligent Memory.
          </p>
        </div>

        {/* Centered Authentication Card */}
        <div className="rounded-2xl border border-[#252B3B] bg-[#0E1322]/90 p-6 sm:p-8 shadow-[0_0_50px_-15px_rgba(139,92,246,0.28)] backdrop-blur-xl">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {heading}
            </h1>
            <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed">
              {subtitle}
            </p>
          </div>

          {children}

          {footer && (
            <div className="mt-6 pt-5 border-t border-[#252B3B] text-center text-sm text-[#94A3B8]">
              {footer}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export function GoogleAuthButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 text-sm font-medium text-[#0F172A] shadow-sm transition-all hover:bg-slate-100 active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>Continue with Google</span>
    </button>
  );
}

export function OrContinueDivider() {
  return (
    <div className="relative my-5 flex items-center">
      <div className="flex-grow border-t border-[#252B3B]" />
      <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
        OR CONTINUE WITH
      </span>
      <div className="flex-grow border-t border-[#252B3B]" />
    </div>
  );
}
