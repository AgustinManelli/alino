import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { getUser } from "@/lib/api/user/actions";
import { getLists } from "@/lib/api/list/actions";
import { getStreakData } from "@/lib/api/dashboard/actions";
import { SIGN_IN_PATH } from "@/lib/auth/constants";
import { ONBOARDING_PATH } from "@/lib/onboarding/constants";
import { StreakData } from "@/hooks/dashboard/useStreak";
import { UserStoreProvider } from "@/components/providers/UserStoreProvider";
import { type UserPreferences } from "@/store/useUserPreferencesStore";
import { SupportedLanguage } from "@/lib/i18n/types";

import { AppContent } from "./AppContent";
import { TopBlurEffect } from "@/components/ui/top-blur-effect";

import styles from "./AlinoAppLayout.module.css";

export default async function AlinoAppLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  const userResult = await getUser();

  if (userResult.error || !userResult.data?.user) {
    redirect(SIGN_IN_PATH);
  }

  const user = userResult.data.user;

  if (user.user_private?.onboarding_completed !== true) {
    redirect(ONBOARDING_PATH);
  }

  const [listsResult, streakResult] = await Promise.all([
    getLists(),
    getStreakData(),
  ]);

  const cookieStore = cookies();

  const initialSidebarCollapsed =
    cookieStore.get("sidebar-collapsed")?.value === "true";

  const cookiePosition = cookieStore.get("sidebar-position")?.value as
    | "left"
    | "right"
    | undefined;

  const dbPrefs = user.user_private?.preferences as Partial<UserPreferences> | null;
  const initialSidebarPosition: "left" | "right" =
    cookiePosition ?? dbPrefs?.sidebarPosition ?? "left";

  const cookieLang = cookieStore.get("user-language")?.value as
    | SupportedLanguage
    | undefined;
  const initialLanguage: SupportedLanguage =
    (dbPrefs?.language as SupportedLanguage) ?? cookieLang ?? "es";

  const initialStreakData = streakResult?.data
    ? (streakResult.data as StreakData)
    : null;

  return (
    <section className={styles.alinoAppLayoutContainer}>
      <TopBlurEffect />
      <UserStoreProvider
        user={user}
        initialSidebarCollapsed={initialSidebarCollapsed}
        initialSidebarPosition={initialSidebarPosition}
        initialLanguage={initialLanguage}
        initialListsData={listsResult?.data ?? null}
        initialStreakData={initialStreakData}
      >
        <AppContent>{children}</AppContent>
      </UserStoreProvider>
    </section>
  );
}
