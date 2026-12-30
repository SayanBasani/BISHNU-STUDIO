export interface RedactedError {
  name: string;
  code?: string;
  statusCode?: number;
  message: string;
}

const MAX_LOG_MESSAGE_LEN = 300;

/**
 * Scrub credentials, connection strings, tokens, cookies, OTPs, emails,
 * and private cloud storage endpoints from log text.
 */
export function redactSensitiveText(input: string): string {
  if (!input) return "";
  let out = String(input);

  // Database & cache connection URLs
  out = out.replace(
    /\b(?:postgres(?:ql)?|libsql|mysql|redis|rediss):\/\/[^\s"'`<>]+/gi,
    "[REDACTED_DB_URL]"
  );

  // Cloudflare R2 endpoint URLs (contain account ID)
  out = out.replace(
    /https?:\/\/[a-z0-9.-]*r2\.cloudflarestorage\.com[^\s"'`<>]*/gi,
    "[REDACTED_R2_ENDPOINT]"
  );

  // Authorization header tokens
  out = out.replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "$1 [REDACTED]");

  // Common secret/token/cookie/password key-value pairs
  out = out.replace(
    /\b(password|passwd|secret|token|session_?token|bishnu_session|api_?key|access_?key(?:_?id)?|secret_?access_?key|cookie|set-cookie|authorization)\s*([=:])\s*(?:"[^"]*"|'[^']*'|[^\s,;&}]+)/gi,
    "$1$2[REDACTED]"
  );

  // OTP / verification code values in log text
  out = out.replace(
    /\b(otp|verification\s*code|devcodehint|code)\s*([=:])\s*["']?\d{4,8}["']?/gi,
    "$1$2[REDACTED_OTP]"
  );

  // AWS/R2 style access keys
  out = out.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, "[REDACTED_KEY]");

  // Email addresses
  out = out.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    "[REDACTED_EMAIL]"
  );

  if (out.length > MAX_LOG_MESSAGE_LEN) {
    return `${out.slice(0, MAX_LOG_MESSAGE_LEN)}... [truncated]`;
  }
  return out;
}

/**
 * Extract only safe, redacted diagnostic fields from an unknown thrown error.
 * Prevents dumping raw driver/SDK error objects, request headers, or SQL params.
 */
export function redactErrorForLog(error: unknown): RedactedError {
  if (!error) {
    return { name: "UnknownError", message: "No error details" };
  }

  if (typeof error === "string") {
    return { name: "Error", message: redactSensitiveText(error) };
  }

  const errObj = error as Record<string, any>;
  const name = typeof errObj.name === "string" && errObj.name ? errObj.name : "Error";
  const rawCode = errObj.code ?? errObj.errno;
  const code = rawCode !== undefined && rawCode !== null ? String(rawCode) : undefined;
  const rawStatus =
    errObj.statusCode ?? errObj.status ?? errObj.$metadata?.httpStatusCode;
  const statusCode =
    typeof rawStatus === "number" && Number.isFinite(rawStatus)
      ? rawStatus
      : undefined;
  const rawMsg =
    typeof errObj.message === "string" ? errObj.message : String(error);

  return {
    name,
    ...(code ? { code } : {}),
    ...(statusCode !== undefined ? { statusCode } : {}),
    message: redactSensitiveText(rawMsg),
  };
}
