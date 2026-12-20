import { cookies } from "next/headers";
import esOnboarding from "@/lib/i18n/locales/es/onboarding.json";
import enOnboarding from "@/lib/i18n/locales/en/onboarding.json";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "@/lib/i18n/types";

const ONBOARDING_RESOURCES = {
  es: esOnboarding,
  en: enOnboarding,
} as const;

export function resolveOnboardingLanguage(): SupportedLanguage {
  const cookieLang = cookies().get("user-language")?.value;
  if (cookieLang === "en" || cookieLang === "es") {
    return cookieLang;
  }
  return DEFAULT_LANGUAGE;
}

export function getOnboardingMessages(lang: SupportedLanguage) {
  return ONBOARDING_RESOURCES[lang];
}

export type OnboardingMessages = ReturnType<typeof getOnboardingMessages>;
