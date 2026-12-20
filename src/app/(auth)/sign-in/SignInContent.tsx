"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { IAStarsLoader } from "@/components/ui/icons/ia-loader";
import { SIGN_IN_PATH, type AuthErrorCode } from "@/lib/auth/constants";
import type { AuthMessages } from "@/lib/auth/i18n";
import { customToast } from "@/lib/toasts";
import { AuthForm } from "../components/auth-form";
import styles from "./SignIn.module.css";

interface SignInContentProps {
  messages: AuthMessages;
  errorCode: AuthErrorCode | null;
  nextPath: string | null;
}

export function SignInContent({
  messages,
  errorCode,
  nextPath,
}: SignInContentProps) {
  const router = useRouter();
  const shownErrorRef = useRef<AuthErrorCode | null>(null);

  useEffect(() => {
    if (!errorCode || shownErrorRef.current === errorCode) return;
    shownErrorRef.current = errorCode;

    const description =
      messages.errors[errorCode] ?? messages.errors.UNKNOWN_ERROR;
    customToast.error(messages.errors.title, description);

    const nextUrl = nextPath
      ? `${SIGN_IN_PATH}?next=${encodeURIComponent(nextPath)}`
      : SIGN_IN_PATH;
    router.replace(nextUrl, { scroll: false });
  }, [errorCode, messages.errors, nextPath, router]);

  return (
    <AuthForm
      topContent={
        <div className={styles.iaBadgeContainer}>
          <IAStarsLoader
            size={12}
            color="#e2a5ff"
            duration={2}
            title={messages.badge}
            strokeWidth={1}
          />
          <span className={styles.badgeLabel}>{messages.badge}</span>
        </div>
      }
      title={messages.title}
      description={messages.description}
      messages={messages}
      nextPath={nextPath}
      showOAuth={true}
    />
  );
}
