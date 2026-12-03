import { BugSeverity, BugStatus, RunStatus, TestCaseStatus } from "@/types/qa";

const RUN_STATUS_STYLES: Record<
  RunStatus,
  { badge: string; dot: string }
> = {
  Completed: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dot: "bg-emerald-500",
  },
  Failed: {
    badge: "bg-red-50 text-red-700 border-red-200/80",
    dot: "bg-red-500",
  },
  Running: {
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    dot: "bg-amber-500 animate-pulse",
  },
  Pending: {
    badge: "bg-zinc-100 text-zinc-600 border-zinc-200",
    dot: "bg-zinc-400",
  },
  "Not Tested": {
    badge: "bg-zinc-50 text-zinc-500 border-zinc-200",
    dot: "bg-zinc-300",
  },
};

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const style = RUN_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}

const BUG_STATUS_STYLES: Record<BugStatus, string> = {
  New: "bg-red-50 text-red-700 border-red-200/80",
  Investigating: "bg-amber-50 text-amber-700 border-amber-200/80",
  Fixed: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
};

export function BugStatusBadge({ status }: { status: BugStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${BUG_STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

const SEVERITY_STYLES: Record<BugSeverity, { dot: string; text: string }> = {
  Critical: { dot: "bg-red-600", text: "text-red-700" },
  High: { dot: "bg-amber-500", text: "text-amber-700" },
  Medium: { dot: "bg-zinc-500", text: "text-zinc-700" },
  Low: { dot: "bg-zinc-300", text: "text-zinc-500" },
};

export function SeverityIndicator({ severity }: { severity: BugSeverity }) {
  const style = SEVERITY_STYLES[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {severity}
    </span>
  );
}

const TEST_CASE_STATUS_STYLES: Record<TestCaseStatus, string> = {
  Passed: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  Failed: "bg-red-50 text-red-700 border-red-200/80",
  Flaky: "bg-amber-50 text-amber-700 border-amber-200/80",
};

export function TestCaseStatusBadge({ status }: { status: TestCaseStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${TEST_CASE_STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
