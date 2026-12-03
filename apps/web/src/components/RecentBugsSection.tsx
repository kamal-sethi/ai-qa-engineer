import { BugIssue } from "@/types/qa";
import { BugStatusBadge, SeverityIndicator } from "./StatusBadge";

interface RecentBugsSectionProps {
  bugs: BugIssue[];
  onSelectBug: (bug: BugIssue) => void;
  onViewAll?: () => void;
}

export function RecentBugsSection({
  bugs,
  onSelectBug,
  onViewAll,
}: RecentBugsSectionProps) {
  return (
    <section
      aria-labelledby="recent-bugs-heading"
      className="rounded-lg border border-zinc-200 bg-white"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
        <div>
          <h2
            id="recent-bugs-heading"
            className="text-sm font-semibold text-zinc-900"
          >
            Recent Bugs
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Anomalies and regressions flagged during execution
          </p>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            View all
          </button>
        )}
      </div>

      <ul className="divide-y divide-zinc-200/80">
        {bugs.map((bug) => (
          <li key={bug.id}>
            <button
              type="button"
              onClick={() => onSelectBug(bug)}
              className="flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-zinc-50/80"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-zinc-900 leading-snug">
                  {bug.title}
                </p>
                <div className="shrink-0">
                  <BugStatusBadge status={bug.status} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                <span className="font-medium text-zinc-700">
                  {bug.applicationName}
                </span>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <SeverityIndicator severity={bug.severity} />
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <span className="tabular-nums">{bug.dateDiscovered}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
