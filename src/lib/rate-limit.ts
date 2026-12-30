/**
 * Bishnu Studio — Trusted Client IP Extraction & Rate Limiter
 *
 * - Removes global `setInterval()` so the module is safe on Cloudflare Workers / Edge runtimes.
 * - Exposes `getClientIp(req)` prioritizing platform-verified headers
 *   (`cf-connecting-ip`, `x-vercel-forwarded-for`, `x-real-ip`, first valid `x-forwarded-for`).
 * - Exposes a `RateLimitStore` interface + `checkRateLimitAsync()` so multi-instance
 *   deployments (Vercel / Cloudflare / scaled Render) can plug in Upstash Redis or Cloudflare KV.
 */

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec?: number;
}

export interface RateLimitStore {
  check(
    key: string,
    options: RateLimitOptions
  ): Promise<RateLimitResult> | RateLimitResult;
}

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const MAX_IP_LENGTH = 45;
const MAX_IDENTIFIER_LENGTH = 128;
const MAX_IN_MEMORY_KEYS = 2000;

const rateLimitStore = new Map<string, RateLimitRecord>();
let customDistributedStore: RateLimitStore | null = null;
let lastPruneAt = 0;

function pruneExpiredKeys(now: number) {
  if (now - lastPruneAt < 60_000 && rateLimitStore.size < MAX_IN_MEMORY_KEYS) {
    return;
  }
  lastPruneAt = now;
  rateLimitStore.forEach((record, key) => {
    if (now > record.resetAt) {
      rateLimitStore.delete(key);
    }
  });
  // Hard cap to avoid unbounded memory growth under spoofed identifier floods
  if (rateLimitStore.size > MAX_IN_MEMORY_KEYS) {
    const excess = rateLimitStore.size - MAX_IN_MEMORY_KEYS;
    let removed = 0;
    const keys = Array.from(rateLimitStore.keys());
    for (const k of keys) {
      rateLimitStore.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

function normalizeIpCandidate(raw: string): string | null {
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip surrounding brackets on IPv6 (e.g. "[::1]" or "[::1]:3000")
  if (candidate.startsWith("[")) {
    const end = candidate.indexOf("]");
    if (end === -1) return null;
    candidate = candidate.slice(1, end);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    // Strip port from IPv4:port
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  if (candidate.length === 0 || candidate.length > MAX_IP_LENGTH) {
    return null;
  }

  // Strict IPv4 validation (each octet 0..255)
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(candidate)) {
    const octets = candidate.split(".").map(Number);
    if (octets.every((n) => n >= 0 && n <= 255)) {
      return candidate;
    }
    return null;
  }

  // Strict IPv6 validation (hex groups, colons, optional embedded IPv4)
  if (
    candidate.includes(":") &&
    /^[0-9a-fA-F:.]+$/.test(candidate) &&
    candidate.split("::").length <= 2
  ) {
    return candidate.toLowerCase();
  }

  return null;
}

/**
 * Extract a validated, bounded client IP address from request headers.
 * Precedence follows platform-verified headers:
 *   1. `cf-connecting-ip` (Cloudflare)
 *   2. `x-vercel-forwarded-for` (Vercel)
 *   3. `x-real-ip` (Nginx / Render / reverse proxy)
 *   4. First valid entry in `x-forwarded-for`
 * Returns `"127.0.0.1"` when no valid IP header is present.
 */
export function getClientIp(req: { headers: { get(name: string): string | null } }): string {
  const platformHeaders = [
    req.headers.get("cf-connecting-ip"),
    req.headers.get("x-vercel-forwarded-for"),
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for"),
  ];

  for (const headerVal of platformHeaders) {
    if (!headerVal) continue;
    const firstToken = headerVal.split(",")[0];
    const validIp = normalizeIpCandidate(firstToken);
    if (validIp) {
      return validIp;
    }
  }

  return "127.0.0.1";
}

/**
 * Configure an external distributed rate-limit store (e.g. Upstash Redis or Cloudflare KV).
 * Pass `null` to revert to the built-in in-memory store.
 */
export function setRateLimitStore(store: RateLimitStore | null) {
  customDistributedStore = store;
}

function buildRateLimitKey(identifier: string, action: string): string {
  const safeId = (identifier || "unknown").trim().slice(0, MAX_IDENTIFIER_LENGTH);
  const safeAction = (action || "default").trim().slice(0, 64);
  return `${safeAction}:${safeId}`;
}

export function checkRateLimit(
  identifier: string,
  action: string,
  options: RateLimitOptions = { limit: 10, windowMs: 60 * 1000 }
): RateLimitResult {
  const key = buildRateLimitKey(identifier, action);
  const now = Date.now();
  pruneExpiredKeys(now);

  const record = rateLimitStore.get(key);

  if (!record || now > record.resetAt) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + options.windowMs,
    });
    return { allowed: true, remaining: options.limit - 1 };
  }

  if (record.count >= options.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  record.count += 1;
  return { allowed: true, remaining: options.limit - record.count };
}

/**
 * Async rate-limit check that delegates to a configured distributed store
 * (Upstash Redis / Cloudflare KV) when present, falling back to in-memory locally.
 */
export async function checkRateLimitAsync(
  identifier: string,
  action: string,
  options: RateLimitOptions = { limit: 10, windowMs: 60 * 1000 }
): Promise<RateLimitResult> {
  if (customDistributedStore) {
    const key = buildRateLimitKey(identifier, action);
    return await customDistributedStore.check(key, options);
  }
  return checkRateLimit(identifier, action, options);
}
