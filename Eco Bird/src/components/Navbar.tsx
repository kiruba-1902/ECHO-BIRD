import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { NAV_ITEMS } from "@/components/Sidebar";
import { SearchBar } from "@/components/SearchBar";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function Navbar() {
  const {
    theme,
    toggleTheme,
    globalQuery,
    setGlobalQuery,
    setMobileMenuOpen,
  } = useAppState();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.path === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.path)
    ) ??
    (location.pathname === "/settings"
      ? { label: "Settings", path: "/settings" }
      : { label: "Eco Bird", path: "/" });

  const handleQuickAsk = () => {
    if (!globalQuery.trim()) return;
    navigate(`/chat?q=${encodeURIComponent(globalQuery.trim())}`);
    setGlobalQuery("");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border-subtle bg-bg-base/85 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden rounded-lg border border-border-subtle p-2 text-text-muted hover:text-text-main hover:bg-bg-card"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold text-text-main truncate">
              {currentNav.label}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Memory Synced
            </span>
          </div>
        </div>
      </div>

      {/* Global Quick AI Search */}
      <div className="hidden md:block flex-1 max-w-md">
        <SearchBar
          value={globalQuery}
          onChange={setGlobalQuery}
          onSubmit={handleQuickAsk}
          placeholder="Ask Eco Bird anything across your organization... (Enter)"
        />
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => navigate("/documents")}
          className="hidden sm:inline-flex"
        >
          <Plus className="h-3.5 w-3.5 text-accent" />
          <span>Upload</span>
        </Button>

        <Button
          size="sm"
          onClick={() => navigate("/chat")}
          className="hidden sm:inline-flex bg-gradient-to-r from-primary to-secondary"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Ask AI</span>
        </Button>

        <button
          type="button"
          onClick={() => {
            toggleTheme();
            showToast({
              title: `Switched to ${theme === "dark" ? "Light" : "Dark"} mode`,
              variant: "info",
            });
          }}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-muted hover:text-text-main hover:border-primary/40 transition-colors"
          aria-label="Toggle theme"
          title="Toggle color theme"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-muted hover:text-text-main hover:border-primary/40 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border-subtle bg-bg-card p-3 shadow-2xl z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border-subtle">
                <span className="text-xs font-semibold text-text-main">
                  Proactive Memory Alerts
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] text-primary hover:underline"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate("/forgotten");
                  }}
                  className="w-full rounded-lg bg-bg-elevated/70 p-2.5 text-left hover:bg-bg-elevated transition-colors"
                >
                  <p className="text-xs font-medium text-accent">
                    94% Forgotten Knowledge Match
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Project Nova DB latency matches Project Alpha Technical Report.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate("/decisions");
                  }}
                  className="w-full rounded-lg bg-bg-elevated/70 p-2.5 text-left hover:bg-bg-elevated transition-colors"
                >
                  <p className="text-xs font-medium text-amber-400">
                    Contradiction Detected
                  </p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Webhook retry policy conflicts with Incident #409 postmortem.
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
