"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

import { LoadingIcon } from "@/components/ui/icons/icons";
import { loginWithOAuth } from "@/lib/auth/client-actions";
import type { OAuthProvider } from "@/lib/auth/constants";
import type { AuthMessages } from "@/lib/auth/i18n";
import { customToast } from "@/lib/toasts";
import styles from "./OauthButton.module.css";

interface OauthButtonProps {
  providerName: string;
  providerType: OAuthProvider;
  messages: AuthMessages;
  nextPath?: string | null;
  children?: React.ReactNode;
  text?: boolean;
  disabled?: boolean;
  oauthPending: boolean;
  setOauthPending: (value: boolean) => void;
}

export const OauthButton = ({
  providerName,
  providerType,
  messages,
  nextPath = null,
  children,
  text = true,
  disabled = false,
  oauthPending,
  setOauthPending,
}: OauthButtonProps) => {
  const [isLocalPending, setIsLocalPending] = useState<boolean>(false);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setIsLocalPending(false);
        setOauthPending(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [setOauthPending]);

  const handleLogin = async () => {
    if (oauthPending || disabled) return;
    setIsLocalPending(true);
    setOauthPending(true);

    const { errorCode } = await loginWithOAuth(
      providerType,
      window.location.origin,
      nextPath,
    );

    if (errorCode) {
      setIsLocalPending(false);
      setOauthPending(false);
      const description =
        messages.errors[errorCode] ?? messages.errors.UNKNOWN_ERROR;
      customToast.error(messages.errors.title, description);
    }
  };

  const label = messages.continueWith.replace("{{provider}}", providerName);

  return (
    <motion.button
      className={`${styles.loginOauth} ${styles[providerType]}`}
      type="button"
      onClick={handleLogin}
      disabled={oauthPending || disabled}
      whileTap={oauthPending || disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14 }}
    >
      {isLocalPending ? (
        <LoadingIcon className={styles.loadingIcon} />
      ) : (
        children
      )}
      {text && <span className={styles.label}>{label}</span>}
    </motion.button>
  );
};
