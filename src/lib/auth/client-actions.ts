import { createClient } from "@/utils/supabase/client";
import { clearOfflineDatabase } from "@/lib/offline/db";
import {
  AUTH_CALLBACK_PATH,
  AUTH_ERROR_CODES,
  SIGN_IN_PATH,
  type AuthErrorCode,
  type OAuthProvider,
  sanitizeRedirectPath,
} from "./constants";

const PRESERVED_LOCAL_STORAGE_KEYS = new Set<string>(["theme"]);

export interface OAuthLoginResult {
  errorCode: AuthErrorCode | null;
}

export interface LogoutOptions {
  scope?: "local" | "global";
  clearAllStorage?: boolean;
  ignoreSignOutError?: boolean;
}

export interface LogoutResult {
  errorCode: AuthErrorCode | null;
}

function clearClientStorage(clearAllStorage: boolean): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.clear();
  } catch {
    return;
  }

  try {
    if (clearAllStorage) {
      window.localStorage.clear();
      return;
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && !PRESERVED_LOCAL_STORAGE_KEYS.has(key)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    return;
  }
}

export async function loginWithOAuth(
  providerType: OAuthProvider,
  originUrl: string,
  nextPath?: string | null,
): Promise<OAuthLoginResult> {
  try {
    const supabase = createClient();
    const callbackUrl = new URL(AUTH_CALLBACK_PATH, originUrl);

    if (nextPath) {
      const safeNext = sanitizeRedirectPath(nextPath, "");
      if (safeNext) {
        callbackUrl.searchParams.set("next", safeNext);
      }
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: providerType,
      options: {
        redirectTo: callbackUrl.toString(),
      },
    });

    if (error) {
      return { errorCode: AUTH_ERROR_CODES.OAUTH_INIT_FAILED };
    }

    return { errorCode: null };
  } catch {
    return { errorCode: AUTH_ERROR_CODES.UNKNOWN_ERROR };
  }
}

export async function performLogout(
  options: LogoutOptions = {},
): Promise<LogoutResult> {
  const {
    scope = "local",
    clearAllStorage = false,
    ignoreSignOutError = false,
  } = options;

  try {
    const supabase = createClient();
    await supabase.removeAllChannels();

    const { error } = await supabase.auth.signOut({ scope });
    if (error && !ignoreSignOutError) {
      return { errorCode: AUTH_ERROR_CODES.LOGOUT_FAILED };
    }

    await clearOfflineDatabase();
    clearClientStorage(clearAllStorage);

    if (typeof window !== "undefined") {
      window.location.replace(SIGN_IN_PATH);
    }

    return { errorCode: null };
  } catch {
    if (ignoreSignOutError) {
      await clearOfflineDatabase();
      clearClientStorage(clearAllStorage);
      if (typeof window !== "undefined") {
        window.location.replace(SIGN_IN_PATH);
      }
      return { errorCode: null };
    }
    return { errorCode: AUTH_ERROR_CODES.LOGOUT_FAILED };
  }
}
