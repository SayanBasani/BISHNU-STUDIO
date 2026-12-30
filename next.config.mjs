/** @type {import('next').NextConfig} */
function buildRemotePatterns() {
  const patterns = [
    {
      protocol: "https",
      hostname: "images.unsplash.com",
    },
  ];

  // Dynamically allow configured Cloudflare R2 public delivery domain (if set)
  const r2PublicBase = process.env.R2_PUBLIC_BASE_URL;
  if (r2PublicBase) {
    try {
      const parsed = new URL(r2PublicBase);
      if (parsed.hostname && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
        patterns.push({
          protocol: parsed.protocol.replace(":", ""),
          hostname: parsed.hostname,
        });
      }
    } catch {
      // Ignore malformed URL; R2 adapter handles validation separately
    }
  }

  // Optional comma-separated allowlist of extra trusted HTTPS image hosts
  const extraHosts = (process.env.ALLOWED_IMAGE_HOSTS || "")
    .split(",")
    .map((h) => h.trim())
    .filter((h) => h && !h.includes("*"));

  for (const hostname of extraHosts) {
    if (!patterns.some((p) => p.hostname === hostname)) {
      patterns.push({
        protocol: "https",
        hostname,
      });
    }
  }

  return patterns;
}

function buildCspHeader() {
  const isProd = process.env.NODE_ENV === "production";
  const imgSources = ["'self'", "data:", "blob:", "https://images.unsplash.com"];

  const r2PublicBase = process.env.R2_PUBLIC_BASE_URL;
  if (r2PublicBase) {
    try {
      const parsed = new URL(r2PublicBase);
      if (parsed.origin && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
        imgSources.push(parsed.origin);
      }
    } catch {
      // Ignore malformed URL
    }
  }

  const extraHosts = (process.env.ALLOWED_IMAGE_HOSTS || "")
    .split(",")
    .map((h) => h.trim())
    .filter((h) => h && !h.includes("*"));

  for (const hostname of extraHosts) {
    imgSources.push(`https://${hostname}`);
  }

  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources.join(" ")}`,
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

const nextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    remotePatterns: buildRemotePatterns(),
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=()",
      },
      { key: "X-DNS-Prefetch-Control", value: "off" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Content-Security-Policy", value: buildCspHeader() },
    ];

    if (isProd) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      });
    }

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
