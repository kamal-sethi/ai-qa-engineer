export interface DiscoveredButton {
  text: string;
  type: string | null;
  disabled: boolean;
  ariaLabel: string | null;
}

export interface DiscoveredFormField {
  tag: string;
  type: string | null;
  name: string | null;
  id: string | null;
  placeholder: string | null;
  label: string | null;
  ariaLabel: string | null;
  required: boolean;
}

export interface DiscoveredForm {
  id: string | null;
  action: string | null;
  method: string;
  fields: DiscoveredFormField[];
}

export interface DiscoveredAccessibility {
  hasTitle: boolean;
  hasLangAttribute: boolean;
  lang: string | null;
  hasMainLandmark: boolean;
  h1Count: number;
  imagesWithoutAlt: number;
  inputsWithoutLabel: number;
}

export type PageClassification = "PAGE" | "BROKEN_LINK";

export interface DiscoveredPageResult {
  url: string;
  title: string;
  depth: number;
  statusCode: number | null;
  classification: PageClassification;
  internalLinks: string[];
  buttons: DiscoveredButton[];
  forms: DiscoveredForm[];
  accessibility: DiscoveredAccessibility;
  screenshotPath: string | null;
  loadDurationMs: number;
}

export interface SkippedResource {
  url: string;
  contentType: string | null;
  resourceType: string;
  reason: string;
}

export interface DiscoveryPageError {
  url: string;
  depth: number;
  error: string;
}

export interface DiscoveryResult {
  targetUrl: string;
  normalizedOrigin: string;
  startedAt: string;
  completedAt: string;
  pagesVisited: number;
  maxPages: number;
  maxDepth: number;
  blockedRequestsCount: number;
  pages: DiscoveredPageResult[];
  skippedResources: SkippedResource[];
  errors: DiscoveryPageError[];
}

export interface RunDiscoveryOptions {
  maxPages?: number;
  maxDepth?: number;
  navigationTimeoutMs?: number;
  screenshotDir?: string;
  onPageDiscovered?: (
    page: DiscoveredPageResult,
    pagesCount: number
  ) => Promise<void> | void;
}
