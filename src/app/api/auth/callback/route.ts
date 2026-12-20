import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  AUTH_ERROR_CODES,
  DEFAULT_AUTH_REDIRECT,
  SIGN_IN_PATH,
  resolveSafeOrigin,
  sanitizeRedirectPath,
} from "@/lib/auth/constants";

const ISO_COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

function resolveCountryHeader(request: Request): string | null {
  const rawCountry =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry");
  if (!rawCountry) return null;
  const normalized = rawCountry.trim().toUpperCase();
  return ISO_COUNTRY_CODE_REGEX.test(normalized) ? normalized : null;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = sanitizeRedirectPath(
    requestUrl.searchParams.get("next"),
    DEFAULT_AUTH_REDIRECT,
  );
  const origin = resolveSafeOrigin(request);

  if (!code) {
    const noCodeUrl = new URL(SIGN_IN_PATH, origin);
    noCodeUrl.searchParams.set("error", AUTH_ERROR_CODES.MISSING_CODE);
    return NextResponse.redirect(noCodeUrl);
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (!error && data?.user?.id) {
    const countryCode = resolveCountryHeader(request);
    if (countryCode) {
      const { error: updateError } = await supabase
        .from("user_private")
        .update({ country_code: countryCode })
        .eq("user_id", data.user.id)
        .is("country_code", null);

      if (updateError) {
        console.error("[auth/callback] Failed to update country_code:", updateError.message);
      }
    }

    return NextResponse.redirect(new URL(nextPath, origin));
  }

  const errorUrl = new URL(SIGN_IN_PATH, origin);
  errorUrl.searchParams.set("error", AUTH_ERROR_CODES.AUTH_FAILED);
  return NextResponse.redirect(errorUrl);
}
