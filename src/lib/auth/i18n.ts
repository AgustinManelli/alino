import { cookies } from "next/headers";
import esAuth from "@/lib/i18n/locales/es/auth.json";
import enAuth from "@/lib/i18n/locales/en/auth.json";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "@/lib/i18n/types";

const AUTH_RESOURCES = {
  es: esAuth,
  en: enAuth,
} as const;

export function resolveRequestLanguage(): SupportedLanguage {
  const cookieLang = cookies().get("user-language")?.value;
  if (cookieLang === "en" || cookieLang === "es") {
    return cookieLang;
  }
  return DEFAULT_LANGUAGE;
}

export function getAuthMessages(lang: SupportedLanguage) {
  return AUTH_RESOURCES[lang];
}

export type AuthMessages = ReturnType<typeof getAuthMessages>;
