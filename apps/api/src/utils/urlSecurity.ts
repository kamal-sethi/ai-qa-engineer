import dns from "node:dns/promises";
import net from "node:net";
import { ApiError } from "./apiError.js";

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "host.docker.internal",
  "gateway.docker.internal",
  "metadata.google.internal",
  "metadata.goog",
]);

const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home",
  ".corp",
];

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

export interface SafeUrlOptions {
  /**
   * When true (default for Playwright worker navigation), DNS resolution must
   * succeed. Set to false only for pre-persistence API validation when
   * external DNS may be unavailable or fictional staging domains are tested.
   */
  requireDnsResolution?: boolean;
  /**
   * When true, follows HTTP redirects manually and validates every hop's
   * protocol, hostname, and resolved IP before allowing navigation.
   */
  verifyRedirects?: boolean;
  maxRedirects?: number;
  timeoutMs?: number;
}

function ipv4ToInt(ip: string): number {
  return ip
    .split(".")
    .reduce((acc, octet) => ((acc << 8) | Number(octet)) >>> 0, 0);
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const num = ipv4ToInt(ip);
  const inRange = (cidrBase: string, prefixLen: number): boolean => {
    const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
    return (num & mask) === (ipv4ToInt(cidrBase) & mask);
  };

  return (
    inRange("0.0.0.0", 8) || // Current network
    inRange("10.0.0.0", 8) || // RFC1918 private
    inRange("100.64.0.0", 10) || // CGNAT (RFC6598)
    inRange("127.0.0.0", 8) || // Loopback
    inRange("169.254.0.0", 16) || // Link-local & cloud metadata
    inRange("172.16.0.0", 12) || // RFC1918 private
    inRange("192.0.0.0", 24) || // IETF protocol assignments
    inRange("192.0.2.0", 24) || // TEST-NET-1
    inRange("192.168.0.0", 16) || // RFC1918 private
    inRange("198.18.0.0", 15) || // Benchmarking
    inRange("198.51.100.0", 24) || // TEST-NET-2
    inRange("203.0.113.0", 24) || // TEST-NET-3
    inRange("224.0.0.0", 4) || // Multicast
    inRange("240.0.0.0", 4) // Reserved / broadcast
  );
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().split("%")[0];

  if (normalized === "::" || normalized === "::1") {
    return true;
  }

  // Handle IPv4-mapped IPv6 addresses (e.g., ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIpv4(mapped);
    }
    const hexParts = mapped.split(":");
    if (hexParts.length === 2) {
      const high = parseInt(hexParts[0], 16);
      const low = parseInt(hexParts[1], 16);
      if (!Number.isNaN(high) && !Number.isNaN(low)) {
        const ipv4 = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
        return isPrivateOrReservedIpv4(ipv4);
      }
    }
  }

  // Unique local addresses (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  const firstSegment = parseInt(normalized.split(":")[0] || "0", 16);
  if ((firstSegment & 0xfe00) === 0xfc00) return true;
  if ((firstSegment & 0xffc0) === 0xfe80) return true;
  if ((firstSegment & 0xff00) === 0xff00) return true;
  if (normalized.startsWith("2001:db8:")) return true;

  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIpv4(ip);
  if (version === 6) return isPrivateOrReservedIpv6(ip);
  return true; // Fail closed on unrecognized IP format
}

function stripIpv6Brackets(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]")
    ? hostname.slice(1, -1)
    : hostname;
}

export function parseAndValidateUrlString(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ApiError(400, "Invalid URL format", "INVALID_URL");
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new ApiError(
      400,
      "Only HTTP and HTTPS protocols are allowed",
      "UNSAFE_URL_PROTOCOL"
    );
  }

  if (parsed.username || parsed.password) {
    throw new ApiError(
      400,
      "URLs containing embedded credentials are not allowed",
      "UNSAFE_URL_CREDENTIALS"
    );
  }

  const hostname = stripIpv6Brackets(parsed.hostname.toLowerCase());
  if (!hostname) {
    throw new ApiError(400, "URL must include a valid hostname", "INVALID_URL");
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new ApiError(
      400,
      "Localhost and internal network hostnames are not allowed",
      "UNSAFE_URL_DESTINATION"
    );
  }

  if (net.isIP(hostname) !== 0 && isPrivateOrReservedIp(hostname)) {
    throw new ApiError(
      400,
      "Private, loopback, and reserved IP addresses are not allowed",
      "UNSAFE_URL_DESTINATION"
    );
  }

  return parsed;
}

export async function assertSafeDnsResolution(
  hostname: string,
  requireDnsResolution: boolean
): Promise<string[]> {
  const cleanHost = stripIpv6Brackets(hostname);
  if (net.isIP(cleanHost) !== 0) {
    if (isPrivateOrReservedIp(cleanHost)) {
      throw new ApiError(
        400,
        "Private, loopback, and reserved IP addresses are not allowed",
        "UNSAFE_URL_DESTINATION"
      );
    }
    return [cleanHost];
  }

  try {
    const records = await dns.lookup(cleanHost, { all: true, verbatim: true });
    if (records.length === 0) {
      throw new ApiError(
        400,
        "Target hostname did not resolve to any IP address",
        "UNRESOLVABLE_HOST"
      );
    }

    for (const record of records) {
      if (isPrivateOrReservedIp(record.address)) {
        throw new ApiError(
          400,
          "Target hostname resolves to a restricted internal network address",
          "UNSAFE_URL_DESTINATION"
        );
      }
    }

    return records.map((r) => r.address);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (!requireDnsResolution) {
      return [];
    }
    throw new ApiError(
      400,
      "Unable to resolve target hostname safely",
      "UNRESOLVABLE_HOST"
    );
  }
}

/**
 * Reusable security boundary for validating user-supplied URLs and future
 * Playwright browser navigation targets (including DNS and redirect hops).
 */
export async function validateSafeNavigationUrl(
  rawUrl: string,
  options: SafeUrlOptions = {}
): Promise<URL> {
  const {
    requireDnsResolution = true,
    verifyRedirects = false,
    maxRedirects = 5,
    timeoutMs = 5000,
  } = options;

  let currentUrl = parseAndValidateUrlString(rawUrl);
  await assertSafeDnsResolution(currentUrl.hostname, requireDnsResolution);

  if (!verifyRedirects) {
    return currentUrl;
  }

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl.toString(), {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
      });

      if (!REDIRECT_STATUS_CODES.has(response.status)) {
        return currentUrl;
      }

      const location = response.headers.get("location");
      if (!location) {
        return currentUrl;
      }

      const nextUrl = new URL(location, currentUrl);
      currentUrl = parseAndValidateUrlString(nextUrl.toString());
      await assertSafeDnsResolution(currentUrl.hostname, requireDnsResolution);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new ApiError(
    400,
    "Target URL exceeded maximum allowed redirects",
    "TOO_MANY_REDIRECTS"
  );
}
