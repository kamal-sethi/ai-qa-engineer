import { ArrowUpRight, Clock, FileSearch, Globe, Loader2 } from "lucide-react";
import { Application } from "@/types/qa";
import { RunStatusBadge } from "./StatusBadge";

interface ApplicationsSectionProps {
  applications: Application[];
  isLoading?: boolean;
  onSelectApplication: (app: Application) => void;
  onViewAll?: () => void;
}

export function ApplicationsSection({
  applications,
  isLoading = false,
  onSelectApplication,
  onViewAll,
}: ApplicationsSectionProps) {
  return (
    <section
      aria-labelledby="applications-heading"
      className="rounded-lg border border-zinc-200 bg-white"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
        <div>
          <h2
            id="applications-heading"
            className="text-sm font-semibold text-zinc-900"
          >
            Connected Applications
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Staging environments indexed by the autonomous QA agent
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

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 px-5 py-12 text-xs text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin text-zinc-400" aria-hidden="true" />
          Loading connected applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
          <Globe className="h-6 w-6 text-zinc-300" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-medium text-zinc-900">
            No applications registered yet
          </p>
          <p className="mt-1 max-w-xs text-xs text-zinc-500">
            Click Add Application to connect a staging URL and start autonomous discovery.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-zinc-200/80 md:grid-cols-2 md:divide-y-0 md:gap-px md:bg-zinc-200/80">
          {applications.map((app) => {
            const isDiscovering =
              app.discoveryStatus === "PENDING" ||
              app.discoveryStatus === "RUNNING";
            const pagesCount = app.pagesCount ?? 0;

            return (
              <div
                key={app.id}
                className="flex flex-col justify-between bg-white p-5 transition-colors hover:bg-zinc-50/70"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-zinc-900">
                        {app.name}
                      </h3>
                      <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">
                        {app.stagingUrl}
                      </p>
                    </div>
                    <RunStatusBadge status={app.latestRunStatus} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                      {app.lastTested}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      {isDiscovering ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin text-amber-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileSearch
                          className="h-3.5 w-3.5 text-zinc-400"
                          aria-hidden="true"
                        />
                      )}
                      {app.discoveryStatus === "PENDING"
                        ? "Queued for discovery"
                        : app.discoveryStatus === "RUNNING"
                          ? `Discovering... (${pagesCount} pages)`
                          : `${pagesCount} pages discovered`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <span className="text-[11px] text-zinc-400 tabular-nums">
                    {app.discoveryStatus === "FAILED"
                      ? "Discovery failed"
                      : app.discoveryStatus === "COMPLETED"
                        ? "Discovery complete"
                        : "Playwright crawler"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectApplication(app)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-900 transition-colors"
                  >
                    View details
                    <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
