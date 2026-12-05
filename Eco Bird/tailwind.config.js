import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Geist", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        "bg-base": "var(--memora-bg)",
        "bg-sidebar": "var(--memora-sidebar)",
        "bg-card": "var(--memora-card)",
        "bg-elevated": "var(--memora-elevated)",
        "border-subtle": "var(--memora-border)",
        "text-main": "var(--memora-text)",
        "text-muted": "var(--memora-muted)",
        primary: {
          DEFAULT: "#8B5CF6",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#6366F1",
          foreground: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#22D3EE",
          foreground: "#090D18",
        },
      },
      boxShadow: {
        glow: "0 0 32px -8px rgba(139, 92, 246, 0.35)",
        "glow-cyan": "0 0 28px -8px rgba(34, 211, 238, 0.28)",
        card: "0 1px 0 0 rgba(255, 255, 255, 0.03) inset, 0 12px 32px -12px rgba(0, 0, 0, 0.45)",
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
    },
  },
  plugins: [animate],
};
