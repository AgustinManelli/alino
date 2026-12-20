import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_AUTH_REDIRECT,
  REFERRAL_COOKIE_MAX_AGE,
  REFERRAL_COOKIE_NAME,
  SIGN_IN_PATH,
  normalizeReferralCode,
  sanitizeRedirectPath,
} from "@/lib/auth/constants";

const PUBLIC_PATHS = [
  SIGN_IN_PATH,
  "/api/auth/callback",
  "/api/push/trigger",
  "/api/webhooks",
  "/api/cron/process-phases",
  "/api/cron/notifications",
];

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const isApiPath = pathname.startsWith("/api");

  if (isApiPath) {
    return NextResponse.next({ request: { headers: request.headers } });
  }

  let supabaseResponse = NextResponse.next({
    request: { headers: request.headers },
  });

  const normalizedRef = normalizeReferralCode(
    request.nextUrl.searchParams.get("ref"),
  );
  if (normalizedRef) {
    supabaseResponse.cookies.set(REFERRAL_COOKIE_NAME, normalizedRef, {
      maxAge: REFERRAL_COOKIE_MAX_AGE,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectWithCookies = (url: URL) => {
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  };

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = user ? DEFAULT_AUTH_REDIRECT : SIGN_IN_PATH;
    return redirectWithCookies(url);
  }

  if (!user && !isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = SIGN_IN_PATH;
    url.search = "";
    const intendedPath = sanitizeRedirectPath(`${pathname}${search}`, "");
    if (intendedPath && intendedPath !== DEFAULT_AUTH_REDIRECT) {
      url.searchParams.set("next", intendedPath);
    }
    return redirectWithCookies(url);
  }

  if (user && pathname.startsWith(SIGN_IN_PATH)) {
    const nextPath = sanitizeRedirectPath(
      request.nextUrl.searchParams.get("next"),
      DEFAULT_AUTH_REDIRECT,
    );
    const targetUrl = new URL(nextPath, request.url);
    return redirectWithCookies(targetUrl);
  }

  return supabaseResponse;
}
