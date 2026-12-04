"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Bot, CheckCircle2, Menu, Plus, X } from "lucide-react";
import {
  INITIAL_BUGS,
  INITIAL_TEST_CASES,
  INITIAL_TEST_RUNS,
} from "@/data/mockData";
import {
  fetchApplicationDetailRequest,
  fetchApplicationsRequest,
  triggerDiscoveryRequest,
  type ApiApplicationData,
  type DiscoveryRunStatus,
} from "@/lib/api";
import {
  Application,
  BugIssue,
  BugStatus,
  NavSection,
  RunStatus,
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

function mapDiscoveryStatusToRunStatus(
  status?: DiscoveryRunStatus
): RunStatus {
  switch (status) {
    case "COMPLETED":
      return "Completed";
    case "RUNNING":
      return "Running";
    case "FAILED":
      return "Failed";
    case "PENDING":
      return "Pending";
    default:
      return "Not Tested";
  }
}

function formatRelativeTime(isoDate: string | null): string {
  if (!isoDate) return "Not tested yet";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(isoDate).toLocaleDateString();
}

function mapApiApplication(record: ApiApplicationData): Application {
  const latestRun = record.discoveryRuns?.[0];
  const discoveryStatus = latestRun?.status;

  let lastTested = "Not tested yet";
  if (discoveryStatus === "PENDING") lastTested = "Queued for discovery";
  else if (discoveryStatus === "RUNNING") lastTested = "Discovering now";
  else if (latestRun?.completedAt) lastTested = formatRelativeTime(latestRun.completedAt);
  else if (latestRun?.createdAt) lastTested = formatRelativeTime(latestRun.createdAt);

  return {
    id: record.id,
    name: record.name,
    stagingUrl: record.url,
    lastTested,
    testCasesCount: 0,
    latestRunStatus: mapDiscoveryStatusToRunStatus(discoveryStatus),
    discoveredElements: 0,
    discoveredRoutes: latestRun?.pages?.map((p) => p.url) ?? [],
    framework: "Web App",
    discoveryStatus,
    discoveryRunId: latestRun?.id,
    pagesCount: latestRun?.pagesCount ?? 0,
    discoveryError: latestRun?.errorMessage ?? null,
    discoverySummary: latestRun?.summary ?? null,
    discoveredPages: latestRun?.pages ?? [],
  };
}

export function DashboardClient() {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(true);
  const [appsError, setAppsError] = useState<string | null>(null);

  const [testRuns] = useState<TestRun[]>(INITIAL_TEST_RUNS);
  const [bugs, setBugs] = useState<BugIssue[]>(INITIAL_BUGS);
  const [testCases] = useState(INITIAL_TEST_CASES);

  const [totalRunsCount] = useState(128);
  const [passedRunsCount] = useState(112);
  const [bugsDiscoveredCount] = useState(16);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [selectedRun, setSelectedRun] = useState<TestRun | null>(null);
  const [selectedBug, setSelectedBug] = useState<BugIssue | null>(null);
  const [successNotice, setSuccessNotice] = useState<Application | null>(null);

  const loadApplications = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsLoadingApps(true);
    try {
      const response = await fetchApplicationsRequest();
      setApplications(response.data.map(mapApiApplication));
      setAppsError(null);
    } catch (error) {
      setAppsError(
        error instanceof Error
          ? error.message
          : "Unable to load applications from the backend."
      );
    } finally {
      setIsLoadingApps(false);
    }
  }, []);

  const loadApplicationDetail = useCallback(async (id: string) => {
    try {
      const response = await fetchApplicationDetailRequest(id);
      const mapped = mapApiApplication(response.data);
      setSelectedApp((prev) => (prev && prev.id === id ? mapped : prev));
    } catch {
      // Keep existing selectedApp summary if detail fetch fails transiently
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchApplicationsRequest()
      .then((response) => {
        if (cancelled) return;
        setApplications(response.data.map(mapApiApplication));
        setAppsError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setAppsError(
          error instanceof Error
            ? error.message
            : "Unable to load applications from the backend."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingApps(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const hasActiveDiscovery = applications.some(
    (app) =>
      app.discoveryStatus === "PENDING" || app.discoveryStatus === "RUNNING"
  );

  // Poll application list while any discovery run is active
  useEffect(() => {
    if (!hasActiveDiscovery) return;
    const timer = setInterval(() => {
      void loadApplications(false);
    }, 2500);
    return () => clearInterval(timer);
  }, [hasActiveDiscovery, loadApplications]);

  // Poll open application detail drawer while its discovery run is active
  const selectedAppId = selectedApp?.id ?? null;
  const isSelectedAppDiscovering =
    selectedApp?.discoveryStatus === "PENDING" ||
    selectedApp?.discoveryStatus === "RUNNING";

  const handleSelectApplication = (app: Application) => {
    setIsLoadingDetail(true);
    setSelectedApp(app);
  };

  useEffect(() => {
    if (!selectedAppId) return;
    let cancelled = false;

    fetchApplicationDetailRequest(selectedAppId)
      .then((response) => {
        if (cancelled) return;
        const mapped = mapApiApplication(response.data);
        setSelectedApp((prev) =>
          prev && prev.id === selectedAppId ? mapped : prev
        );
      })
      .catch(() => {
        // Keep existing selectedApp summary if detail fetch fails transiently
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAppId]);

  useEffect(() => {
    if (!selectedAppId || !isSelectedAppDiscovering) return;
    const timer = setInterval(() => {
      void loadApplicationDetail(selectedAppId);
    }, 2500);
    return () => clearInterval(timer);
  }, [selectedAppId, isSelectedAppDiscovering, loadApplicationDetail]);

  const handleApplicationAdded = (created: ApiApplicationData) => {
    const newApp = mapApiApplication(created);
    setApplications((prev) => [newApp, ...prev]);
    setSuccessNotice(newApp);
    setAppsError(null);
  };

  const handleTriggerDiscovery = async (app: Application) => {
    const response = await triggerDiscoveryRequest(app.id);
    const run = response.data;
    const nextStatus = mapDiscoveryStatusToRunStatus(run.status);

    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id
          ? {
            ...item,
            discoveryStatus: run.status,
            discoveryRunId: run.id,
            latestRunStatus: nextStatus,
            lastTested:
              run.status === "RUNNING"
                ? "Discovering now"
                : "Queued for discovery",
            pagesCount: run.pagesCount,
            discoveryError: null,
          }
          : item
      )
    );

    setSelectedApp((prev) =>
      prev && prev.id === app.id
        ? {
          ...prev,
          discoveryStatus: run.status,
          discoveryRunId: run.id,
          latestRunStatus: nextStatus,
          lastTested:
            run.status === "RUNNING"
              ? "Discovering now"
              : "Queued for discovery",
          pagesCount: run.pagesCount,
          discoveryError: null,
          discoveredPages: [],
        }
        : prev
    );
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

          {appsError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {appsError}
              </span>
              <button
                type="button"
                onClick={() => void loadApplications(true)}
                className="font-medium underline underline-offset-2 hover:text-red-900"
              >
                Retry
              </button>
            </div>
          )}

          {successNotice && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold">{successNotice.name}</strong>{" "}
                  was registered ({successNotice.stagingUrl}) and autonomous
                  discovery has started.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedApp(successNotice);
                    setSuccessNotice(null);
                  }}
                  className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                >
                  Open details
                </button>
                <button
                  type="button"
                  onClick={() => setSuccessNotice(null)}
                  className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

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
                    isLoading={isLoadingApps}
                    onSelectApplication={handleSelectApplication}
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
              isLoading={isLoadingApps}
              onSelectApplication={handleSelectApplication}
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
        onSuccess={handleApplicationAdded}
      />

      <ApplicationDetailDrawer
        application={selectedApp}
        isLoadingDetail={isLoadingDetail}
        onClose={() => setSelectedApp(null)}
        onTriggerRun={handleTriggerDiscovery}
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
