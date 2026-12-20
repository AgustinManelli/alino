import { normalizeReferralCode, REFERRAL_COOKIE_NAME } from "@/lib/auth/constants";

export const saveReferralCode = (code: string): void => {
  if (typeof window === "undefined" || !code) return;
  const cleanCode = normalizeReferralCode(code);
  if (!cleanCode) return;
  try {
    window.sessionStorage.setItem(REFERRAL_COOKIE_NAME, cleanCode);
    window.localStorage.setItem(REFERRAL_COOKIE_NAME, cleanCode);
  } catch {
    return;
  }
};

export const getStoredReferralCode = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const sessionVal = normalizeReferralCode(
      window.sessionStorage.getItem(REFERRAL_COOKIE_NAME),
    );
    if (sessionVal) return sessionVal;

    const localVal = normalizeReferralCode(
      window.localStorage.getItem(REFERRAL_COOKIE_NAME),
    );
    if (localVal) return localVal;

    const match = document.cookie.match(
      new RegExp(`(^|;\\s*)${REFERRAL_COOKIE_NAME}=([^;]*)`),
    );
    if (match && match[2]) {
      return normalizeReferralCode(decodeURIComponent(match[2]));
    }

    return null;
  } catch {
    return null;
  }
};

export const clearStoredReferralCode = (): void => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(REFERRAL_COOKIE_NAME);
    window.localStorage.removeItem(REFERRAL_COOKIE_NAME);
    document.cookie = `${REFERRAL_COOKIE_NAME}=; Max-Age=0; path=/;`;
  } catch {
    return;
  }
};
