"use client";

import { useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import {
  ApiApplicationData,
  ApiClientError,
  createApplicationRequest,
} from "@/lib/api";

interface AddApplicationModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (application: ApiApplicationData) => void;
}

const URL_ERROR_CODES = new Set([
  "INVALID_URL",
  "UNSAFE_URL_PROTOCOL",
  "UNSAFE_URL_CREDENTIALS",
  "UNSAFE_URL_DESTINATION",
  "UNRESOLVABLE_HOST",
  "TOO_MANY_REDIRECTS",
]);

export function AddApplicationModal({
  open,
  onClose,
  onSuccess,
}: AddApplicationModalProps) {
  const [name, setName] = useState("");
  const [stagingUrl, setStagingUrl] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const resetForm = () => {
    setName("");
    setStagingUrl("");
    setNameError(null);
    setUrlError(null);
    setFormError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const validateFields = (trimmedName: string, trimmedUrl: string): boolean => {
    let valid = true;

    if (!trimmedName) {
      setNameError("Application name is required.");
      valid = false;
    } else {
      setNameError(null);
    }

    if (!trimmedUrl) {
      setUrlError("Staging website URL is required.");
      valid = false;
    } else {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setUrlError("Only HTTP and HTTPS URLs are allowed.");
          valid = false;
        } else {
          setUrlError(null);
        }
      } catch {
        setUrlError(
          "Please enter a valid URL (e.g. https://staging.example.com)."
        );
        valid = false;
      }
    }

    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    const trimmedUrl = stagingUrl.trim();
    setFormError(null);

    if (!validateFields(trimmedName, trimmedUrl)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await createApplicationRequest({
        name: trimmedName,
        url: trimmedUrl,
      });

      resetForm();
      onSuccess(response.data);
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        let mappedToField = false;

        if (error.details && error.details.length > 0) {
          for (const detail of error.details) {
            if (detail.field === "name") {
              setNameError(detail.message);
              mappedToField = true;
            } else if (detail.field === "url") {
              setUrlError(detail.message);
              mappedToField = true;
            }
          }
        }

        if (URL_ERROR_CODES.has(error.code)) {
          setUrlError(error.message);
          mappedToField = true;
        }

        if (!mappedToField) {
          setFormError(error.message);
        }
      } else {
        setFormError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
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
        onClick={handleClose}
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
              Register a staging website URL for your QA workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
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
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. My E-commerce App"
              disabled={isSubmitting}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "app-name-error" : undefined}
              className={`mt-1.5 block w-full rounded-md border bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 disabled:bg-zinc-50 ${
                nameError
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                  : "border-zinc-300 focus:border-zinc-900 focus:ring-zinc-900"
              }`}
            />
            {nameError && (
              <p id="app-name-error" className="mt-1.5 text-xs text-red-600">
                {nameError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="staging-url"
              className="block text-xs font-medium text-zinc-700"
            >
              Staging Website URL
            </label>
            <input
              id="staging-url"
              type="url"
              value={stagingUrl}
              onChange={(e) => {
                setStagingUrl(e.target.value);
                if (urlError) setUrlError(null);
                if (formError) setFormError(null);
              }}
              placeholder="https://staging.example.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? "staging-url-error" : undefined}
              className={`mt-1.5 block w-full rounded-md border bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 disabled:bg-zinc-50 ${
                urlError
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                  : "border-zinc-300 focus:border-zinc-900 focus:ring-zinc-900"
              }`}
            />
            {urlError && (
              <p id="staging-url-error" className="mt-1.5 text-xs text-red-600">
                {urlError}
              </p>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={handleClose}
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
