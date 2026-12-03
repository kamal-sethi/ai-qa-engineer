"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import { Application, BugIssue, BugStatus, TestRun } from "@/types/qa";
import {
  BugStatusBadge,
  RunStatusBadge,
  SeverityIndicator,
} from "./StatusBadge";

interface DrawerShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function DrawerShell({ title, subtitle, onClose, children }: DrawerShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-zinc-900/25 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-4">
          <div className="min-w-0 pr-4">
            <h2 className="truncate text-base font-semibold text-zinc-900">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close details panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ApplicationDetailDrawer({
  application,
  onClose,
  onTriggerRun,
}: {
  application: Application | null;
  onClose: () => void;
  onTriggerRun: (app: Application) => void;
}) {
  const [isTriggering, setIsTriggering] = useState(false);

  if (!application) return null;

  const handleRun = () => {
    setIsTriggering(true);
    setTimeout(() => {
      onTriggerRun(application);
      setIsTriggering(false);
    }, 550);
  };

  return (
    <DrawerShell
      title={application.name}
      subtitle={application.stagingUrl}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50/70 p-4">
          <div>
            <p className="text-xs font-medium text-zinc-500">Latest Run Status</p>
            <div className="mt-1.5">
              <RunStatusBadge status={application.latestRunStatus} />
            </div>
          </div>
          <button
            type="button"
            onClick={handleRun}
            disabled={isTriggering}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-70"
          >
            {isTriggering ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isTriggering ? "Starting crawl..." : "Run Autonomous QA"}
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-4 rounded-lg border border-zinc-200 p-4 text-xs">
          <div>
            <dt className="text-zinc-500">Framework</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {application.framework}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Last Tested</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {application.lastTested}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Generated Test Cases</dt>
            <dd className="mt-1 font-medium tabular-nums text-zinc-900">
              {application.testCasesCount}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Discovered UI Elements</dt>
            <dd className="mt-1 font-medium tabular-nums text-zinc-900">
              {application.discoveredElements}
            </dd>
          </div>
        </dl>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Discovered Routes
          </h3>
          <ul className="mt-2.5 divide-y divide-zinc-100 rounded-lg border border-zinc-200">
            {application.discoveredRoutes.map((route) => (
              <li
                key={route}
                className="flex items-center justify-between px-3.5 py-2.5 font-mono text-xs text-zinc-700"
              >
                <span>{route}</span>
                <span className="text-[11px] font-sans text-zinc-400">
                  Indexed
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-2">
          <a
            href={application.stagingUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900"
          >
            Open staging environment
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </DrawerShell>
  );
}

export function TestRunDetailDrawer({
  run,
  onClose,
}: {
  run: TestRun | null;
  onClose: () => void;
}) {
  if (!run) return null;

  return (
    <DrawerShell
      title={run.applicationName}
      subtitle={run.runLabel}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50/70 p-4">
          <div className="flex items-center gap-3">
            <RunStatusBadge status={run.status} />
            <span className="text-xs text-zinc-500 tabular-nums">
              {run.date}
            </span>
          </div>
          <span className="font-mono text-xs text-zinc-700">{run.duration}</span>
        </div>

        <dl className="grid grid-cols-3 gap-3 rounded-lg border border-zinc-200 p-4 text-xs">
          <div>
            <dt className="text-zinc-500">Total Tests</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-zinc-900">
              {run.totalTests}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Passed</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-emerald-700">
              {run.passed}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-500">Failed</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-red-600">
              {run.failed}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between rounded-md border border-zinc-200 px-3.5 py-2.5 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            {run.browser}
          </span>
          <span className="text-zinc-500">Trigger: {run.trigger}</span>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Playwright Execution Trace
          </h3>
          <ul className="mt-2.5 space-y-2.5">
            {run.steps.map((step) => (
              <li
                key={step.id}
                className="rounded-lg border border-zinc-200 p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {step.status === "Passed" && (
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    )}
                    {step.status === "Failed" && (
                      <XCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                        aria-hidden="true"
                      />
                    )}
                    {(step.status === "Running" || step.status === "Pending") && (
                      <Clock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p className="font-medium text-zinc-900">{step.name}</p>
                      {step.selector && (
                        <p className="mt-1 font-mono text-[11px] text-zinc-500">
                          {step.selector}
                        </p>
                      )}
                    </div>
                  </div>
                  {step.durationMs > 0 && (
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400">
                      {step.durationMs}ms
                    </span>
                  )}
                </div>

                {step.error && (
                  <div className="mt-2.5 rounded border border-red-200 bg-red-50/80 p-2.5 font-mono text-[11px] text-red-700">
                    {step.error}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DrawerShell>
  );
}

export function BugDetailDrawer({
  bug,
  onClose,
  onUpdateStatus,
}: {
  bug: BugIssue | null;
  onClose: () => void;
  onUpdateStatus: (bugId: string, status: BugStatus) => void;
}) {
  if (!bug) return null;

  const statuses: BugStatus[] = ["New", "Investigating", "Fixed"];

  return (
    <DrawerShell
      title={bug.title}
      subtitle={`${bug.applicationName} · ${bug.route}`}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4">
          <div className="flex items-center gap-3">
            <SeverityIndicator severity={bug.severity} />
            <span className="text-xs text-zinc-400">·</span>
            <BugStatusBadge status={bug.status} />
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            Discovered {bug.dateDiscovered}
          </span>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Status
          </h3>
          <div className="mt-2 inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => onUpdateStatus(bug.id, status)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  bug.status === status
                    ? "bg-white text-zinc-900 shadow-xs ring-1 ring-zinc-200"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            AI Diagnosis
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-700">
            {bug.summary}
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Target Selector
          </h3>
          <div className="mt-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800">
            {bug.selector}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Reproduction Steps
          </h3>
          <ol className="mt-2.5 list-decimal space-y-2 pl-4 text-xs text-zinc-700">
            {bug.reproductionSteps.map((step, index) => (
              <li key={index} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </DrawerShell>
  );
}
