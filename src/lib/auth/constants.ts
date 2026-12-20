export type OAuthProvider = "google" | "github";

export const DEFAULT_AUTH_REDIRECT = "/alino-app";
export const SIGN_IN_PATH = "/sign-in";
export const AUTH_CALLBACK_PATH = "/api/auth/callback";

export const REFERRAL_COOKIE_NAME = "alino_referral_code";
export const REFERRAL_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const REFERRAL_CODE_REGEX = /^[A-Z0-9_-]{2,40}$/;

export const AUTH_ERROR_CODES = {
  MISSING_CODE: "MISSING_CODE",
  AUTH_FAILED: "AUTH_FAILED",
  OAUTH_INIT_FAILED: "OAUTH_INIT_FAILED",
  LOGOUT_FAILED: "LOGOUT_FAILED",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type AuthErrorCode =
  (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export function isAuthErrorCode(value: string | undefined | null): value is AuthErrorCode {
  if (!value) return false;
  return Object.values(AUTH_ERROR_CODES).includes(value as AuthErrorCode);
}

export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback: string = DEFAULT_AUTH_REDIRECT,
): string {
  if (!rawPath || typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  if (trimmed.startsWith(SIGN_IN_PATH)) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function normalizeReferralCode(rawCode: string | null | undefined): string | null {
  if (!rawCode || typeof rawCode !== "string") return null;
  const cleaned = rawCode.trim().toUpperCase().replace(/^@/, "");
  if (!REFERRAL_CODE_REGEX.test(cleaned)) return null;
  return cleaned;
}

export function resolveSafeOrigin(request: Request): string {
  const requestUrl = new URL(request.url);
  const allowedOrigins = new Set<string>([requestUrl.origin]);

  const configuredUrls = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
  ];

  for (const candidate of configuredUrls) {
    if (!candidate) continue;
    try {
      allowedOrigins.add(new URL(candidate).origin);
    } catch {
      continue;
    }
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    const safeProto = forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : "https";
    try {
      const candidateOrigin = new URL(`${safeProto}://${forwardedHost}`).origin;
      if (allowedOrigins.has(candidateOrigin)) {
        return candidateOrigin;
      }
    } catch {
      return requestUrl.origin;
    }
  }

  return requestUrl.origin;
}
