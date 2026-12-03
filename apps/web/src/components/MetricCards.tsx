import { Activity, Bug, CheckCircle2, Globe, TrendingDown } from "lucide-react";

interface MetricCardsProps {
  applicationsCount: number;
  totalTestRuns: number;
  testsPassed: number;
  bugsDiscovered: number;
}

export function MetricCards({
  applicationsCount,
  totalTestRuns,
  testsPassed,
  bugsDiscovered,
}: MetricCardsProps) {
  const passRate =
    totalTestRuns > 0 ? ((testsPassed / totalTestRuns) * 100).toFixed(1) : "0.0";

  return (
    <section aria-label="Summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Applications */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">Applications</span>
          <Globe className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {applicationsCount}
          </span>
          <span className="text-xs text-zinc-500">total connected</span>
        </div>
      </div>

      {/* 2. Total Test Runs */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">Total Test Runs</span>
          <Activity className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {totalTestRuns}
          </span>
          <span className="text-xs text-zinc-500">Playwright executions</span>
        </div>
      </div>

      {/* 3. Tests Passed */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">Tests Passed</span>
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {testsPassed}
          </span>
          <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium tabular-nums text-emerald-700">
            {passRate}% pass rate
          </span>
        </div>
      </div>

      {/* 4. Bugs Discovered */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">Bugs Discovered</span>
          <Bug className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {bugsDiscovered}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            12% vs last wk
          </span>
        </div>
      </div>
    </section>
  );
}
