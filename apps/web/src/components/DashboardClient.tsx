"use client";

import { useState } from "react";
import { Bot, Menu, Plus } from "lucide-react";
import {
  INITIAL_APPLICATIONS,
  INITIAL_BUGS,
  INITIAL_TEST_CASES,
  INITIAL_TEST_RUNS,
} from "@/data/mockData";
import {
  Application,
  BugIssue,
  BugStatus,
  NavSection,
  TestRun,
} from "@/types/qa";
import { AddApplicationModal } from "./AddApplicationModal";
import { ApplicationsSection } from "./ApplicationsSection";
import {
  ApplicationDetailDrawer,
  BugDetailDrawer,
  TestRunDetailDrawer,
} from "./DetailDrawers";
import { MetricCards } from "./MetricCards";
import { RecentBugsSection } from "./RecentBugsSection";
import { RecentTestRunsTable } from "./RecentTestRunsTable";
import { HelpView, SettingsView, TestCasesView } from "./SecondaryViews";
import { Sidebar } from "./Sidebar";

const SECTION_META: Record<
  NavSection,
  { title: string; subtitle: string; showAddButton?: boolean }
> = {
  overview: {
    title: "Overview",
    subtitle: "Monitor your applications, test executions and discovered issues.",
    showAddButton: true,
  },
  applications: {
    title: "Applications",
    subtitle: "Manage connected staging URLs and discovered UI surfaces.",
    showAddButton: true,
  },
  "test-runs": {
    title: "Test Runs",
    subtitle: "Inspect autonomous Playwright executions and step-by-step traces.",
  },
  "test-cases": {
    title: "Test Cases",
    subtitle: "Review AI-generated and custom end-to-end test scenarios.",
  },
  bugs: {
    title: "Bugs & Issues",
    subtitle: "Triage regressions and UI anomalies discovered by the QA agent.",
  },
  settings: {
    title: "Settings",
    subtitle: "Configure autonomous crawl behavior and Playwright runner defaults.",
  },
  help: {
    title: "Help & Documentation",
    subtitle: "Guides and CI webhook integration for AI QA Engineer.",
  },
};

export function DashboardClient() {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [applications, setApplications] =
    useState<Application[]>(INITIAL_APPLICATIONS);
  const [testRuns, setTestRuns] = useState<TestRun[]>(INITIAL_TEST_RUNS);
  const [bugs, setBugs] = useState<BugIssue[]>(INITIAL_BUGS);
  const [testCases] = useState(INITIAL_TEST_CASES);

  const [totalRunsCount, setTotalRunsCount] = useState(128);
  const [passedRunsCount] = useState(112);
  const [bugsDiscoveredCount] = useState(16);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedRun, setSelectedRun] = useState<TestRun | null>(null);
  const [selectedBug, setSelectedBug] = useState<BugIssue | null>(null);

  const handleAddApplication = (name: string, stagingUrl: string) => {
    const newId = `app-${Date.now()}`;
    const newApp: Application = {
      id: newId,
      name,
      stagingUrl,
      lastTested: "Queued now",
      testCasesCount: 0,
      latestRunStatus: "Pending",
      discoveredElements: 0,
      discoveredRoutes: ["/"],
      framework: "Detecting...",
    };

    const initialRun: TestRun = {
      id: `run-${Date.now()}`,
      applicationId: newId,
      applicationName: name,
      runLabel: "Run #1085 · Initial Discovery",
      date: "Dec 3, 2026 · Just now",
      totalTests: 0,
      passed: 0,
      failed: 0,
      status: "Pending",
      duration: "—",
      trigger: "Autonomous Crawl",
      browser: "Chromium 131 (Playwright)",
      steps: [
        {
          id: "step-init",
          name: "Queued for initial DOM & route discovery",
          status: "Pending",
          durationMs: 0,
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    setTestRuns((prev) => [initialRun, ...prev]);
    setTotalRunsCount((prev) => prev + 1);
  };

  const handleTriggerRun = (app: Application) => {
    const newRun: TestRun = {
      id: `run-${Date.now()}`,
      applicationId: app.id,
      applicationName: app.name,
      runLabel: `Run #${1085 + testRuns.length} · Autonomous Crawl`,
      date: "Dec 3, 2026 · Just now",
      totalTests: app.testCasesCount || 12,
      passed: 0,
      failed: 0,
      status: "Running",
      duration: "0m 04s",
      trigger: "Manual",
      browser: "Chromium 131 (Playwright)",
      steps: [
        {
          id: "step-live-1",
          name: `Crawling ${app.stagingUrl} and verifying interactive elements`,
          status: "Running",
          durationMs: 0,
        },
      ],
    };

    setTestRuns((prev) => [newRun, ...prev]);
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? { ...item, latestRunStatus: "Running", lastTested: "Running now" }
          : item
      )
    );
    setSelectedApp((prev) =>
      prev && prev.id === app.id
        ? { ...prev, latestRunStatus: "Running", lastTested: "Running now" }
        : prev
    );
    setTotalRunsCount((prev) => prev + 1);
  };

  const handleUpdateBugStatus = (bugId: string, status: BugStatus) => {
    setBugs((prev) =>
      prev.map((b) => (b.id === bugId ? { ...b, status } : b))
    );
    setSelectedBug((prev) =>
      prev && prev.id === bugId ? { ...prev, status } : prev
    );
  };

  const openBugsCount = bugs.filter((b) => b.status !== "Fixed").length;
  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-zinc-50/40 text-zinc-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        bugCount={openBugsCount}
      />

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden">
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
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
      </header>

      {/* Main Content */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Page Header */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
                {meta.title}
              </h1>
              <p className="mt-1 text-sm text-zinc-500">{meta.subtitle}</p>
            </div>

            {meta.showAddButton && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Application
              </button>
            )}
          </div>

          {/* Section Content */}
          {activeSection === "overview" && (
            <div className="space-y-6">
              <MetricCards
                applicationsCount={applications.length}
                totalTestRuns={totalRunsCount}
                testsPassed={passedRunsCount}
                bugsDiscovered={bugsDiscoveredCount}
              />

              <RecentTestRunsTable
                runs={testRuns}
                onSelectRun={setSelectedRun}
                onViewAll={() => setActiveSection("test-runs")}
              />

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="xl:col-span-7">
                  <ApplicationsSection
                    applications={applications}
                    onSelectApplication={setSelectedApp}
                    onViewAll={() => setActiveSection("applications")}
                  />
                </div>
                <div className="xl:col-span-5">
                  <RecentBugsSection
                    bugs={bugs}
                    onSelectBug={setSelectedBug}
                    onViewAll={() => setActiveSection("bugs")}
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === "applications" && (
            <ApplicationsSection
              applications={applications}
              onSelectApplication={setSelectedApp}
            />
          )}

          {activeSection === "test-runs" && (
            <RecentTestRunsTable
              runs={testRuns}
              onSelectRun={setSelectedRun}
              title="All Test Runs"
            />
          )}

          {activeSection === "test-cases" && (
            <TestCasesView testCases={testCases} />
          )}

          {activeSection === "bugs" && (
            <RecentBugsSection bugs={bugs} onSelectBug={setSelectedBug} />
          )}

          {activeSection === "settings" && <SettingsView />}

          {activeSection === "help" && <HelpView />}
        </div>
      </main>

      {/* Modals & Detail Drawers */}
      <AddApplicationModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddApplication}
      />

      <ApplicationDetailDrawer
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onTriggerRun={handleTriggerRun}
      />

      <TestRunDetailDrawer
        run={selectedRun}
        onClose={() => setSelectedRun(null)}
      />

      <BugDetailDrawer
        bug={selectedBug}
        onClose={() => setSelectedBug(null)}
        onUpdateStatus={handleUpdateBugStatus}
      />
    </div>
  );
}
