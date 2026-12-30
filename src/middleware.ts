import { NextRequest, NextResponse } from "next/server";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CSRF_EXEMPT_PREFIXES = ["/api/webhooks/"];

function extractOriginHost(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

function getAllowedHosts(req: NextRequest): Set<string> {
  const allowed = new Set<string>();

  const hostHeader = req.headers.get("host");
  if (hostHeader) {
    allowed.add(hostHeader.trim().toLowerCase());
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedHost) {
    const first = forwardedHost.split(",")[0]?.trim().toLowerCase();
    if (first) allowed.add(first);
  }

  for (const envUrl of [process.env.NEXT_PUBLIC_BASE_URL, process.env.APP_URL]) {
    if (!envUrl) continue;
    const h = extractOriginHost(envUrl);
    if (h) allowed.add(h);
  }

  return allowed;
}

export function validateCsrfOrigin(req: NextRequest): { allowed: boolean; reason?: string } {
  const method = req.method.toUpperCase();
  if (!STATE_CHANGING_METHODS.has(method)) {
    return { allowed: true };
  }

  const pathname = req.nextUrl.pathname;
  if (CSRF_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return { allowed: true };
  }

  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const sourceHeader = originHeader || refererHeader;

  // Non-browser clients (curl, server-to-server) omit Origin/Referer.
  // Browser cross-origin POST/PUT/PATCH/DELETE always sends Origin.
  if (!sourceHeader) {
    return { allowed: true };
  }

  const sourceHost = extractOriginHost(sourceHeader);
  if (!sourceHost) {
    return { allowed: false, reason: "Invalid request Origin header." };
  }

  const allowedHosts = getAllowedHosts(req);
  if (allowedHosts.size === 0 || allowedHosts.has(sourceHost)) {
    return { allowed: true };
  }

  return { allowed: false, reason: "Cross-origin state-changing request rejected." };
}

export function middleware(req: NextRequest) {
  const check = validateCsrfOrigin(req);
  if (!check.allowed) {
    return NextResponse.json(
      { error: `Forbidden. ${check.reason || "CSRF validation failed."}` },
      { status: 403 }
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
