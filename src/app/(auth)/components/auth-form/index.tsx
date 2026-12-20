"use client";

import { useState } from "react";
import { motion } from "motion/react";

import { GithubIcon, GoogleIcon } from "@/components/ui/icons/icons";
import type { AuthMessages } from "@/lib/auth/i18n";
import { OauthButton } from "../oauth-button";
import styles from "./AuthForm.module.css";

interface AuthFormProps {
  title: React.ReactNode;
  description: React.ReactNode;
  topContent?: React.ReactNode;
  messages: AuthMessages;
  nextPath?: string | null;
  showOAuth?: boolean;
}

export const AuthForm = ({
  title,
  description,
  topContent,
  messages,
  nextPath = null,
  showOAuth = false,
}: AuthFormProps) => {
  const [oauthPending, setOauthPending] = useState<boolean>(false);

  return (
    <motion.article
      className={styles.authFormContainer}
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <header className={styles.authFormHeader}>
        {topContent && (
          <div className={styles.authFormTopContent}>{topContent}</div>
        )}
        <div className={styles.authFormTextGroup}>
          <h1 className={styles.authFormTitle}>{title}</h1>
          <p className={styles.authFormDescription}>{description}</p>
        </div>
      </header>

      {showOAuth && (
        <nav className={styles.authFormOAuthButtons}>
          <OauthButton
            providerName="Google"
            providerType="google"
            messages={messages}
            nextPath={nextPath}
            oauthPending={oauthPending}
            setOauthPending={setOauthPending}
          >
            <GoogleIcon style={{ width: "22px" }} />
          </OauthButton>
          <OauthButton
            providerName="GitHub"
            providerType="github"
            messages={messages}
            nextPath={nextPath}
            oauthPending={oauthPending}
            setOauthPending={setOauthPending}
          >
            <GithubIcon style={{ width: "22px" }} />
          </OauthButton>
        </nav>
      )}
    </motion.article>
  );
};
