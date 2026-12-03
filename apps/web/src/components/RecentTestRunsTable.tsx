import { ChevronRight } from "lucide-react";
import { TestRun } from "@/types/qa";
import { RunStatusBadge } from "./StatusBadge";

interface RecentTestRunsTableProps {
  runs: TestRun[];
  onSelectRun: (run: TestRun) => void;
  title?: string;
  onViewAll?: () => void;
}

export function RecentTestRunsTable({
  runs,
  onSelectRun,
  title = "Recent Test Runs",
  onViewAll,
}: RecentTestRunsTableProps) {
  return (
    <section
      aria-labelledby="recent-test-runs-heading"
      className="rounded-lg border border-zinc-200 bg-white"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
        <div>
          <h2
            id="recent-test-runs-heading"
            className="text-sm font-semibold text-zinc-900"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Autonomous Playwright suites triggered across staging environments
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200/80 bg-zinc-50/60 text-xs font-medium text-zinc-500">
              <th scope="col" className="px-5 py-3 font-medium">
                Application
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Test Run
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Date
              </th>
              <th scope="col" className="px-4 py-3 font-medium text-right">
                Tests
              </th>
              <th scope="col" className="px-4 py-3 font-medium text-right">
                Passed
              </th>
              <th scope="col" className="px-4 py-3 font-medium text-right">
                Failed
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-3 font-medium text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/80">
            {runs.map((run) => (
              <tr
                key={run.id}
                onClick={() => onSelectRun(run)}
                className="group cursor-pointer transition-colors hover:bg-zinc-50/90"
              >
                <td className="whitespace-nowrap px-5 py-3.5 font-medium text-zinc-900">
                  {run.applicationName}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-zinc-600">
                  <span className="font-mono text-xs text-zinc-700">
                    {run.runLabel}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-zinc-500 tabular-nums">
                  {run.date}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-medium tabular-nums text-zinc-700">
                  {run.totalTests}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-medium tabular-nums text-emerald-700">
                  {run.passed}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3.5 text-right text-xs font-medium tabular-nums ${
                    run.failed > 0 ? "text-red-600" : "text-zinc-400"
                  }`}
                >
                  {run.failed}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <RunStatusBadge status={run.status} />
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRun(run);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900"
                  >
                    Inspect
                    <ChevronRight
                      className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
