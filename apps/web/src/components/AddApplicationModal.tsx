"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";

interface AddApplicationModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (name: string, stagingUrl: string) => void;
}

export function AddApplicationModal({
  open,
  onClose,
  onAdd,
}: AddApplicationModalProps) {
  const [name, setName] = useState("");
  const [stagingUrl, setStagingUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedUrl = stagingUrl.trim();

    if (!trimmedName) {
      setError("Please enter an application name.");
      return;
    }

    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("Staging URL must start with http:// or https://");
        return;
      }
    } catch {
      setError("Please enter a valid staging URL (e.g. https://staging.example.com).");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    setTimeout(() => {
      onAdd(trimmedName, trimmedUrl);
      setIsSubmitting(false);
      setName("");
      setStagingUrl("");
      onClose();
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-app-modal-title"
    >
      <div
        className="fixed inset-0 bg-zinc-900/30 transition-opacity"
        onClick={isSubmitting ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-lg border border-zinc-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2
              id="add-app-modal-title"
              className="text-sm font-semibold text-zinc-900"
            >
              Add Application
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Connect a staging URL for autonomous Playwright exploration.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label
              htmlFor="app-name"
              className="block text-xs font-medium text-zinc-700"
            >
              Application Name
            </label>
            <input
              id="app-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Customer Billing Portal"
              disabled={isSubmitting}
              className="mt-1.5 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 disabled:bg-zinc-50"
            />
          </div>

          <div>
            <label
              htmlFor="staging-url"
              className="block text-xs font-medium text-zinc-700"
            >
              Staging URL
            </label>
            <input
              id="staging-url"
              type="url"
              value={stagingUrl}
              onChange={(e) => setStagingUrl(e.target.value)}
              placeholder="https://staging.example.com"
              disabled={isSubmitting}
              className="mt-1.5 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 disabled:bg-zinc-50"
            />
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-70"
            >
              {isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {isSubmitting ? "Connecting..." : "Connect Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
