"use client";

import { useState } from "react";
import { motion } from "motion/react";

import { LoadingIcon, LogOut } from "@/components/ui/icons/icons";
import { performLogout } from "@/lib/auth/client-actions";
import { customToast } from "@/lib/toasts";
import styles from "../OnboardingLayout.module.css";

interface OnboardingLogoutButtonProps {
  ariaLabel: string;
  errorTitle: string;
  errorMessage: string;
}

export function OnboardingLogoutButton({
  ariaLabel,
  errorTitle,
  errorMessage,
}: OnboardingLogoutButtonProps) {
  const [isPending, setIsPending] = useState(false);

  const handleLogout = async () => {
    if (isPending) return;
    setIsPending(true);
    const { errorCode } = await performLogout({ scope: "local" });
    if (errorCode) {
      setIsPending(false);
      customToast.error(errorTitle, errorMessage);
    }
  };

  return (
    <motion.button
      type="button"
      className={styles.logoutButton}
      onClick={() => void handleLogout()}
      disabled={isPending}
      aria-label={ariaLabel}
      title={ariaLabel}
      whileTap={isPending ? undefined : { scale: 0.97 }}
    >
      {isPending ? (
        <LoadingIcon className={styles.logoutIcon} />
      ) : (
        <LogOut className={styles.logoutIcon} />
      )}
    </motion.button>
  );
}
