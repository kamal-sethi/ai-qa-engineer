"use client";

import {
  Activity,
  Bot,
  Bug,
  FileCheck2,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Settings,
  X,
} from "lucide-react";
import { NavSection } from "@/types/qa";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  bugCount: number;
}

const PRIMARY_NAV: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "applications", label: "Applications", icon: Globe },
  { id: "test-runs", label: "Test Runs", icon: Activity },
  { id: "test-cases", label: "Test Cases", icon: FileCheck2 },
  { id: "bugs", label: "Bugs & Issues", icon: Bug },
];

const SECONDARY_NAV: { id: NavSection; label: string; icon: typeof Settings }[] = [
  { id: "settings", label: "Settings", icon: Settings },
  { id: "help", label: "Help & Documentation", icon: HelpCircle },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  bugCount,
}: SidebarProps) {
  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-zinc-50/70 border-r border-zinc-200">
      <div>
        {/* Brand */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-zinc-200/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-zinc-900">
              AI QA Engineer
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="px-3 pt-4 space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Workspace
          </p>
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200"
                    : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-zinc-900" : "text-zinc-500"
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {item.id === "bugs" && bugCount > 0 && (
                  <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-zinc-700">
                    {bugCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Secondary Navigation */}
        <nav aria-label="Support and settings" className="px-3 pt-6 space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            System
          </p>
          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200"
                    : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-zinc-900" : "text-zinc-500"
                  }`}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Profile */}
      <div className="border-t border-zinc-200/80 p-3">
        <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-medium text-white">
            AR
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-900">
              Alex Rivera
            </p>
            <p className="truncate text-xs text-zinc-500">
              alex@acme.dev
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {navContent}
      </aside>

      {/* Mobile/Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-zinc-900/25 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
