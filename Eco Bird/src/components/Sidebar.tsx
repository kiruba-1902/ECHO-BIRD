import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileUp,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MessageSquareText,
  Network,
  Scale,
  Settings,
  X,
} from "lucide-react";
import { MemoraLogo } from "@/assets/MemoraLogo";
import { useAuth } from "@/context/AuthContext";
import { useAppState } from "@/hooks/useAppState";
import { cn } from "@/utils/cn";

export const NAV_ITEMS = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "AI Knowledge Chat", path: "/chat", icon: MessageSquareText, badge: "AI" },
  { label: "Knowledge Library", path: "/library", icon: BookOpen },
  { label: "Documents", path: "/documents", icon: FileUp },
  { label: "Knowledge Graph", path: "/graph", icon: Network },
  { label: "Forgotten Knowledge", path: "/forgotten", icon: Lightbulb, badge: "5" },
  { label: "Decisions & Insights", path: "/decisions", icon: Scale },
  { label: "Analytics", path: "/analytics", icon: BarChart3 },
];

interface SidebarProps {
  onOpenHelp: () => void;
}

export function Sidebar({ onOpenHelp }: SidebarProps) {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useAppState();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.fullName || user?.email || "EB")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "EB";

  const handleLogout = async () => {
    await signOut().catch(() => undefined);
    setMobileMenuOpen(false);
    navigate("/login", { replace: true });
  };

  const content = (
    <div className="flex h-full flex-col bg-bg-sidebar border-r border-border-subtle">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border-subtle shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate("/");
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <MemoraLogo className="h-8 w-8 shrink-0" />
          {!sidebarCollapsed && (
            <div className="leading-none">
              <span className="text-base font-bold tracking-tight text-text-main">
                Eco Bird
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-accent mt-0.5">
                Org Intelligence
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle text-text-muted hover:text-text-main hover:bg-bg-elevated transition-colors"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-text-muted hover:text-text-main"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {!sidebarCollapsed && (
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-muted/70">
            Workspace
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              onClick={() => setMobileMenuOpen(false)}
              title={sidebarCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-primary/15 text-text-main border border-primary/30 shadow-sm"
                    : "text-text-muted hover:text-text-main hover:bg-bg-elevated/70 border border-transparent"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-primary to-accent" />
                  )}
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-primary"
                          : "text-text-muted group-hover:text-text-main"
                      )}
                    />
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </div>
                  {!sidebarCollapsed && item.badge && (
                    <span
                      className={cn(
                        "ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        item.badge === "AI"
                          ? "bg-primary/20 text-primary"
                          : "bg-accent/15 text-accent"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className="border-t border-border-subtle px-3 py-3 space-y-1 shrink-0">
        <NavLink
          to="/settings"
          onClick={() => setMobileMenuOpen(false)}
          title={sidebarCollapsed ? "Settings" : undefined}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/15 text-text-main border border-primary/30"
                : "text-text-muted hover:text-text-main hover:bg-bg-elevated/70"
            )
          }
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Settings</span>}
        </NavLink>

        <button
          type="button"
          onClick={() => {
            onOpenHelp();
            setMobileMenuOpen(false);
          }}
          title={sidebarCollapsed ? "Help & Support" : undefined}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-text-muted hover:text-text-main hover:bg-bg-elevated/70 transition-colors"
        >
          <HelpCircle className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Help & Support</span>}
        </button>

        {/* Workspace Profile & Sign Out */}
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-card/80 p-2">
          <button
            type="button"
            onClick={() => {
              navigate("/settings");
              setMobileMenuOpen(false);
            }}
            className="flex flex-1 items-center gap-2.5 text-left min-w-0 hover:opacity-90 transition-opacity"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary text-xs font-bold text-white">
              {initials}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-text-main truncate">
                  {user?.fullName || "Eco Bird Member"}
                </p>
                <p className="text-[11px] text-text-muted truncate">
                  {user?.email || "Authenticated Session"}
                </p>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            title="Sign Out"
            aria-label="Sign Out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-text-muted hover:text-rose-400 hover:border-rose-500/40 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-all duration-200",
          sidebarCollapsed ? "w-[76px]" : "w-[260px]"
        )}
      >
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
