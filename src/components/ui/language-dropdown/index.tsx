"use client";

import { useRouter } from "next/navigation";
import { Dropdown } from "@/components/ui/Dropdown";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/lib/i18n/types";
import styles from "./LanguageDropdown.module.css";

interface LanguageDropdownProps {
  currentLanguage: SupportedLanguage;
  ariaLabel?: string;
}

const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const LanguageDropdown = ({
  currentLanguage,
  ariaLabel = "Language",
}: LanguageDropdownProps) => {
  const router = useRouter();

  const handleSelectLanguage = (lang: SupportedLanguage) => {
    if (lang === currentLanguage) return;

    document.cookie = `user-language=${lang}; Max-Age=${LANGUAGE_COOKIE_MAX_AGE}; path=/; SameSite=Lax`;

    try {
      const stored = JSON.parse(
        window.localStorage.getItem("user-preferences") || "{}",
      ) as Record<string, unknown>;
      window.localStorage.setItem(
        "user-preferences",
        JSON.stringify({ ...stored, language: lang }),
      );
    } catch {
      void 0;
    }

    router.refresh();
  };

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={ariaLabel}
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          width: "40px",
          height: "40px",
          padding: "0",
          backgroundColor: "var(--background-container)",
        }}
        bgColor="var(--background-container)"
        hoverColor="var(--background-over-container-solid)"
      >
        <span className={styles.triggerCode}>
          {currentLanguage.toUpperCase()}
        </span>
      </Dropdown.Trigger>
      <Dropdown.Content>
        {SUPPORTED_LANGUAGES.map((option) => {
          const isActive = option.id === currentLanguage;
          return (
            <Dropdown.Item
              key={option.id}
              onClick={() => handleSelectLanguage(option.id)}
              className={isActive ? styles.active : ""}
            >
              <div className={styles.itemContent}>
                <span className={styles.itemCode}>
                  {option.id.toUpperCase()}
                </span>
                <span className={styles.itemLabel}>{option.label}</span>
              </div>
            </Dropdown.Item>
          );
        })}
      </Dropdown.Content>
    </Dropdown>
  );
};
