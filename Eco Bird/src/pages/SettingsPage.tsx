import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as Switch from "@radix-ui/react-switch";
import * as Tabs from "@radix-ui/react-tabs";
import {
  Bell,
  Building2,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/hooks/useAppState";
import { useToast } from "@/hooks/useToast";
import { Department, TeamMember } from "@/types/memora";
import { cn } from "@/utils/cn";

export function SettingsPage() {
  const { theme, setTheme, team, addTeamMember } = useAppState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Profile state
  const [fullName, setFullName] = useState("Aarav Mehta");
  const [roleTitle, setRoleTitle] = useState("Principal Systems Architect");
  const [email, setEmail] = useState("aarav@ecobird.ai");

  // Organization state
  const [orgName, setOrgName] = useState("Eco Bird Inc.");
  const [orgDomain, setOrgDomain] = useState("ecobird.ai");
  const [retentionDays, setRetentionDays] = useState("730");

  // Invite team member state
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamMember["role"]>("Editor");
  const [inviteDept, setInviteDept] = useState<Department>("Engineering");

  // Notification preferences
  const [notifyForgotten, setNotifyForgotten] = useState(true);
  const [notifyContradictions, setNotifyContradictions] = useState(true);
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(false);

  // Security switches
  const [ssoEnforced, setSsoEnforced] = useState(true);
  const [piiScrubbing, setPiiScrubbing] = useState(true);
  const [auditLogs, setAuditLogs] = useState(true);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    const initials = inviteName
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("")
      .slice(0, 2);

    addTeamMember({
      name: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
      department: inviteDept,
      avatarInitials: initials || "TM",
      lastActive: "Invited just now",
    });

    showToast({
      title: `Invited ${inviteName.trim()}`,
      description: `Added as ${inviteRole} in ${inviteDept}.`,
      variant: "success",
    });
    setInviteName("");
    setInviteEmail("");
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-semibold text-text-main tracking-tight">
          Workspace Settings
        </h2>
        <p className="text-xs sm:text-sm text-text-muted mt-0.5">
          Manage your profile, organization configuration, team permissions, notifications, and appearance.
        </p>
      </div>

      <Tabs.Root defaultValue="profile" className="space-y-5">
        <Tabs.List className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-bg-card p-1.5">
          {[
            { value: "profile", label: "Profile", icon: User },
            { value: "organization", label: "Organization", icon: Building2 },
            { value: "team", label: "Team Management", icon: Users },
            { value: "notifications", label: "Notifications", icon: Bell },
            { value: "theme", label: "Theme", icon: Palette },
            { value: "security", label: "Security & Permissions", icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <Tabs.Trigger
                key={tab.value}
                value={tab.value}
                className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-text-muted transition-all data-[state=active]:bg-primary/15 data-[state=active]:text-text-main data-[state=active]:border data-[state=active]:border-primary/35"
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </Tabs.Trigger>
            );
          })}
        </Tabs.List>

        {/* User Profile */}
        <Tabs.Content value="profile" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-lg font-bold text-white">
              AM
            </div>
            <div>
              <h3 className="text-base font-semibold text-text-main">{fullName}</h3>
              <p className="text-xs text-text-muted">{roleTitle} • Admin</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Role Title</span>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1.5 text-xs sm:col-span-2">
              <span className="text-text-muted font-medium">Work Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              onClick={() =>
                showToast({
                  title: "Profile saved",
                  description: "Updated user profile details.",
                  variant: "success",
                })
              }
            >
              Save Profile Changes
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                navigate("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </Tabs.Content>

        {/* Organization Details */}
        <Tabs.Content value="organization" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-5">
          <h3 className="text-base font-semibold text-text-main">Organization Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Organization Name</span>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Primary Domain</span>
              <input
                type="text"
                value={orgDomain}
                onChange={(e) => setOrgDomain(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Memory Retention (Days)</span>
              <input
                type="number"
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
              />
            </label>
            <div className="space-y-1.5 text-xs">
              <span className="text-text-muted font-medium">Backend Adapter Status</span>
              <div className="rounded-xl border border-border-subtle bg-bg-base px-3 py-2 text-xs text-accent font-mono">
                Simulated Mode (FastAPI Adapter Ready)
              </div>
            </div>
          </div>

          <Button
            onClick={() =>
              showToast({
                title: "Organization settings updated",
                variant: "success",
              })
            }
          >
            Update Organization
          </Button>
        </Tabs.Content>

        {/* Team Management */}
        <Tabs.Content value="team" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-text-main">
                Team Members ({team.length})
              </h3>
              <p className="text-xs text-text-muted">
                Control who can upload, curate, and query organizational memory.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleInvite}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-xl border border-border-subtle bg-bg-elevated/45 p-3"
          >
            <input
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Full name"
              className="sm:col-span-3 rounded-lg border border-border-subtle bg-bg-base px-3 py-2 text-xs text-text-main focus:outline-none focus:border-primary"
            />
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="sm:col-span-4 rounded-lg border border-border-subtle bg-bg-base px-3 py-2 text-xs text-text-main focus:outline-none focus:border-primary"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as TeamMember["role"])}
              className="sm:col-span-2 rounded-lg border border-border-subtle bg-bg-base px-2.5 py-2 text-xs text-text-main focus:outline-none"
            >
              <option value="Admin">Admin</option>
              <option value="Knowledge Architect">Knowledge Architect</option>
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
            </select>
            <select
              value={inviteDept}
              onChange={(e) => setInviteDept(e.target.value as Department)}
              className="sm:col-span-2 rounded-lg border border-border-subtle bg-bg-base px-2.5 py-2 text-xs text-text-main focus:outline-none"
            >
              <option value="Engineering">Engineering</option>
              <option value="Security">Security</option>
              <option value="Data Science">Data Science</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Product">Product</option>
            </select>
            <Button type="submit" size="sm" className="sm:col-span-1">
              <UserPlus className="h-4 w-4" />
            </Button>
          </form>

          <div className="space-y-2">
            {team.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated/35 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                    {member.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-main">{member.name}</p>
                    <p className="text-xs text-text-muted">
                      {member.email} • {member.department}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Badge variant="default">{member.role}</Badge>
                  <span className="text-[11px] text-text-muted">{member.lastActive}</span>
                </div>
              </div>
            ))}
          </div>
        </Tabs.Content>

        {/* Notifications */}
        <Tabs.Content value="notifications" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-4">
          <h3 className="text-base font-semibold text-text-main">Notification Preferences</h3>
          {[
            {
              title: "Proactive Forgotten Knowledge Alerts",
              desc: "Notify when active work matches >85% with historical solutions.",
              checked: notifyForgotten,
              onChange: setNotifyForgotten,
            },
            {
              title: "Decision Contradiction Warnings",
              desc: "Alert engineering leads when new specs conflict with active ADRs.",
              checked: notifyContradictions,
              onChange: setNotifyContradictions,
            },
            {
              title: "Weekly Organizational Memory Digest",
              desc: "Summary of new knowledge connections and detected gaps.",
              checked: notifyWeeklyDigest,
              onChange: setNotifyWeeklyDigest,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-elevated/40 p-4"
            >
              <div>
                <p className="text-sm font-medium text-text-main">{item.title}</p>
                <p className="text-xs text-text-muted mt-0.5">{item.desc}</p>
              </div>
              <Switch.Root
                checked={item.checked}
                onCheckedChange={(v) => {
                  item.onChange(v);
                  showToast({ title: "Notification preference updated", variant: "info" });
                }}
                className="relative h-6 w-11 shrink-0 rounded-full bg-bg-base border border-border-subtle data-[state=checked]:bg-primary transition-colors"
              >
                <Switch.Thumb className="block h-4 w-4 translate-x-1 rounded-full bg-white transition-transform data-[state=checked]:translate-x-6" />
              </Switch.Root>
            </div>
          ))}
        </Tabs.Content>

        {/* Theme Settings */}
        <Tabs.Content value="theme" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-4">
          <h3 className="text-base font-semibold text-text-main">Theme & Appearance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setTheme("dark");
                showToast({ title: "Obsidian Dark theme active", variant: "info" });
              }}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all",
                theme === "dark"
                  ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                  : "border-border-subtle bg-bg-elevated/40"
              )}
            >
              <div className="flex items-center justify-between">
                <Moon className="h-5 w-5 text-primary" />
                {theme === "dark" && <Badge variant="default">Active</Badge>}
              </div>
              <p className="mt-3 text-sm font-semibold text-text-main">
                Eco Bird Obsidian Dark
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                Signature #090D18 canvas with Violet & Cyan intelligence accents
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setTheme("light");
                showToast({ title: "Clean Daylight theme active", variant: "info" });
              }}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all",
                theme === "light"
                  ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                  : "border-border-subtle bg-bg-elevated/40"
              )}
            >
              <div className="flex items-center justify-between">
                <Sun className="h-5 w-5 text-amber-400" />
                {theme === "light" && <Badge variant="default">Active</Badge>}
              </div>
              <p className="mt-3 text-sm font-semibold text-text-main">
                Clean Daylight
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                High-contrast slate surface for bright conference rooms
              </p>
            </button>
          </div>
        </Tabs.Content>

        {/* Security & Permissions */}
        <Tabs.Content value="security" className="rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-card space-y-4">
          <h3 className="text-base font-semibold text-text-main">
            Security & Permissions
          </h3>
          {[
            {
              title: "Enforce Enterprise SAML / OIDC SSO",
              desc: "Require EdDSA short-lived JWT authentication for all workspace members.",
              checked: ssoEnforced,
              onChange: setSsoEnforced,
            },
            {
              title: "Deterministic PII Redaction Before Embedding",
              desc: "Automatically scrub credentials and customer PII prior to vector indexing.",
              checked: piiScrubbing,
              onChange: setPiiScrubbing,
            },
            {
              title: "Immutable AI Query Audit Trail",
              desc: "Log all natural-language queries and cited source accesses for SOC2 compliance.",
              checked: auditLogs,
              onChange: setAuditLogs,
            },
          ].map((sec) => (
            <div
              key={sec.title}
              className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-elevated/40 p-4"
            >
              <div>
                <p className="text-sm font-medium text-text-main">{sec.title}</p>
                <p className="text-xs text-text-muted mt-0.5">{sec.desc}</p>
              </div>
              <Switch.Root
                checked={sec.checked}
                onCheckedChange={(v) => {
                  sec.onChange(v);
                  showToast({ title: "Security policy updated", variant: "success" });
                }}
                className="relative h-6 w-11 shrink-0 rounded-full bg-bg-base border border-border-subtle data-[state=checked]:bg-primary transition-colors"
              >
                <Switch.Thumb className="block h-4 w-4 translate-x-1 rounded-full bg-white transition-transform data-[state=checked]:translate-x-6" />
              </Switch.Root>
            </div>
          ))}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
