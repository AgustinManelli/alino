import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getUser } from "@/lib/api/user/actions";
import { DEFAULT_AUTH_REDIRECT, SIGN_IN_PATH } from "@/lib/auth/constants";
import {
  getOnboardingMessages,
  resolveOnboardingLanguage,
} from "@/lib/onboarding/i18n";
import { OnboardingClient } from "./OnboardingClient";

export function generateMetadata() {
  const lang = resolveOnboardingLanguage();
  const messages = getOnboardingMessages(lang);
  return {
    title: messages.metadata.title,
  };
}

export default async function OnboardingPage() {
  const supabase = createClient();
  const [authResult, profileResult] = await Promise.all([
    supabase.auth.getUser(),
    getUser(),
  ]);

  const authUser = authResult.data?.user;
  const profileUser = profileResult.data?.user;

  if (!authUser || profileResult.error || !profileUser) {
    redirect(SIGN_IN_PATH);
  }

  if (profileUser.user_private?.onboarding_completed === true) {
    redirect(DEFAULT_AUTH_REDIRECT);
  }

  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const appMeta = (authUser.app_metadata ?? {}) as Record<string, unknown>;
  const providers = Array.isArray(appMeta.providers) ? appMeta.providers : [];

  const oauthAvatar =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    profileUser.avatar_url ||
    null;

  const oauthProvider =
    (typeof appMeta.provider === "string" && appMeta.provider) ||
    (typeof providers[0] === "string" && providers[0]) ||
    null;

  const lang = resolveOnboardingLanguage();
  const messages = getOnboardingMessages(lang);

  return (
    <OnboardingClient
      initialUsername={profileUser.username || ""}
      oauthAvatar={oauthAvatar}
      oauthProvider={oauthProvider}
      messages={messages}
    />
  );
}
