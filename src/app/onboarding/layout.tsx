import { AlinoLogo } from "@/components/ui/icons/icons";
import { LanguageDropdown } from "@/components/ui/LanguageDropdown";
import { ThemeDropdown } from "@/components/ui/ThemeDropdown";
import {
  getOnboardingMessages,
  resolveOnboardingLanguage,
} from "@/lib/onboarding/i18n";
import { OnboardingLogoutButton } from "./components/OnboardingLogoutButton";
import styles from "./OnboardingLayout.module.css";

export default function OnboardingLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  const lang = resolveOnboardingLanguage();
  const messages = getOnboardingMessages(lang);

  return (
    <main className={styles.layout}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <div className={styles.logo}>
            <AlinoLogo style={{ height: "100%", width: "auto" }} />
          </div>
          <div className={styles.controls}>
            <LanguageDropdown
              currentLanguage={lang}
              ariaLabel={messages.languageLabel}
            />
            <ThemeDropdown />
            <OnboardingLogoutButton
              ariaLabel={messages.signOutLabel}
              errorTitle={messages.signOutErrorTitle}
              errorMessage={messages.signOutErrorMessage}
            />
          </div>
        </header>

        <section className={styles.content}>{children}</section>
      </div>
    </main>
  );
}
